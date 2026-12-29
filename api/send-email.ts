import type { IncomingMessage, ServerResponse } from "node:http";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import {
  ADMIN_ONLY_EMAIL_EVENTS,
  AUTH_CLIENT_EMAIL_EVENTS,
  PUBLIC_FORM_EMAIL_EVENTS,
  buildEmailsForEvent,
  isValidEmail,
  sanitizeHttpUrl,
  type EmailEventType,
} from "../src/lib/emailTemplates.js";

type VercelRequest = IncomingMessage & {
  body?: unknown;
};

type VercelResponse = ServerResponse & {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => VercelResponse;
};

const PUBLIC_IP_COOLDOWN_MS = 15_000;
const USER_EVENT_COOLDOWN_MS = 5_000;
const MAX_RATE_LIMIT_ENTRIES = 5_000;
const MAX_BODY_BYTES = 32 * 1024;
const MAX_TOKEN_LENGTH = 2048;
const recentPublicRequests = new Map<string, number>();
const recentUserRequests = new Map<string, number>();

const pruneRateLimitMap = (map: Map<string, number>, ttlMs: number, now: number) => {
  if (map.size < MAX_RATE_LIMIT_ENTRIES) return;
  for (const [key, ts] of map.entries()) {
    if (now - ts >= ttlMs) {
      map.delete(key);
    }
  }
};

const verifyTurnstileToken = async (token: string | undefined, remoteIp: string): Promise<boolean> => {
  const secret = (process.env.TURNSTILE_SECRET_KEY || "").trim();
  if (!secret) return true; // Enforced automatically once TURNSTILE_SECRET_KEY is configured in Vercel
  if (!token || token.trim().length === 0 || token.length > MAX_TOKEN_LENGTH) return false;
  try {
    const form = new URLSearchParams({
      secret,
      response: token.trim(),
      remoteip: remoteIp,
    });
    const resp = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: AbortSignal.timeout(5000),
    });
    if (!resp.ok) return false;
    const data = (await resp.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
};

const getClientIp = (req: VercelRequest): string => {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length > 0) {
    return fwd.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
};

const getAllowedOrigins = (): Set<string> => {
  const origins = new Set<string>(["https://www.oomalabs.com", "https://oomalabs.com"]);
  try {
    const configured = new URL(process.env.PUBLIC_SITE_URL || "https://www.oomalabs.com");
    origins.add(configured.origin);
  } catch {
    // Ignore malformed PUBLIC_SITE_URL
  }
  for (const extra of (process.env.ALLOWED_ORIGINS || "").split(",")) {
    const trimmed = extra.trim();
    if (!trimmed) continue;
    try {
      origins.add(new URL(trimmed).origin);
    } catch {
      // Ignore malformed entry
    }
  }
  const isProd = process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";
  if (!isProd) {
    origins.add("http://localhost:8080");
    origins.add("http://127.0.0.1:8080");
    origins.add("http://localhost:5173");
    origins.add("http://127.0.0.1:5173");
  }
  return origins;
};

const isAllowedOrigin = (req: VercelRequest): boolean => {
  const origin = req.headers.origin;
  if (!origin || typeof origin !== "string") return true;
  try {
    return getAllowedOrigins().has(new URL(origin).origin);
  } catch {
    return false;
  }
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ ok: false, error: "Forbidden origin" });
  }

  if (req.body && typeof req.body === "object" && JSON.stringify(req.body).length > MAX_BODY_BYTES) {
    return res.status(413).json({ ok: false, error: "Payload too large" });
  }

  const body = (req.body && typeof req.body === "object" ? req.body : {}) as {
    event?: unknown;
    payload?: unknown;
    honeypot?: unknown;
    turnstileToken?: unknown;
  };

  const event = typeof body.event === "string" ? (body.event as EmailEventType) : undefined;
  const payload: Record<string, unknown> =
    body.payload && typeof body.payload === "object" && !Array.isArray(body.payload)
      ? { ...(body.payload as Record<string, unknown>) }
      : {};
  const honeypot = typeof body.honeypot === "string" ? body.honeypot.slice(0, 512) : "";
  const turnstileToken = typeof body.turnstileToken === "string" ? body.turnstileToken.slice(0, MAX_TOKEN_LENGTH) : undefined;

  if (!event) {
    return res.status(400).json({ ok: false, error: "Missing email event" });
  }

  const isAdminEvent = ADMIN_ONLY_EMAIL_EVENTS.has(event);
  const isClientEvent = AUTH_CLIENT_EMAIL_EVENTS.has(event);
  const isPublicEvent = PUBLIC_FORM_EMAIL_EVENTS.has(event);

  if (!isAdminEvent && !isClientEvent && !isPublicEvent) {
    return res.status(400).json({ ok: false, error: "Unsupported email event" });
  }

  if (isPublicEvent) {
    if (honeypot.trim().length > 0) {
      return res.status(200).json({ ok: true, skipped: true });
    }
    const clientIp = getClientIp(req);
    const ipKey = `${event}:${clientIp}`;
    const now = Date.now();
    pruneRateLimitMap(recentPublicRequests, PUBLIC_IP_COOLDOWN_MS, now);
    const prev = recentPublicRequests.get(ipKey) || 0;
    if (now - prev < PUBLIC_IP_COOLDOWN_MS) {
      return res.status(429).json({ ok: false, error: "Too many requests. Please wait a moment." });
    }
    const turnstileOk = await verifyTurnstileToken(turnstileToken, clientIp);
    if (!turnstileOk) {
      return res.status(403).json({ ok: false, error: "Bot verification failed. Please retry." });
    }
    recentPublicRequests.set(ipKey, now);
  }

  if (isAdminEvent || isClientEvent) {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return res.status(401).json({ ok: false, error: "Authentication required" });
    }

    const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
    const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "").trim();

    if (!supabaseUrl || !supabaseAnonKey) {
      return res.status(503).json({ ok: false, error: "Auth verifier unavailable" });
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    const authUser = userData?.user;
    if (userErr || !authUser) {
      return res.status(401).json({ ok: false, error: "Invalid session token" });
    }

    const { data: isAdminRpc, error: rpcErr } = await supabase.rpc("is_admin");
    const isAdmin = !rpcErr && isAdminRpc === true;

    if (isAdminEvent && !isAdmin) {
      return res.status(403).json({ ok: false, error: "Administrator privileges required" });
    }

    if (isClientEvent && !isAdmin) {
      const userEmail = (authUser.email || "").trim().toLowerCase();
      const claimedEmail = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
      if (!isValidEmail(userEmail)) {
        return res.status(403).json({ ok: false, error: "Verified account email required" });
      }
      if (claimedEmail && claimedEmail !== userEmail) {
        return res.status(403).json({ ok: false, error: "Cannot send client notifications for another account" });
      }
      // Server-side recipient: never trust a client-supplied email address.
      payload.email = userEmail;
      if (event === "referral_submitted") {
        payload.referrerEmail = userEmail;
      }

      const userKey = `${authUser.id}:${event}`;
      const now = Date.now();
      pruneRateLimitMap(recentUserRequests, USER_EVENT_COOLDOWN_MS, now);
      const prev = recentUserRequests.get(userKey) || 0;
      if (now - prev < USER_EVENT_COOLDOWN_MS) {
        return res.status(429).json({ ok: false, error: "Too many requests. Please wait a moment." });
      }
      recentUserRequests.set(userKey, now);
    }
  }

  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!resendApiKey) {
    console.warn("[Resend] RESEND_API_KEY is not configured; skipping email dispatch for event:", event);
    return res.status(200).json({ ok: true, skipped: true, reason: "RESEND_API_KEY not configured" });
  }

  const fromAddress = (process.env.RESEND_FROM_EMAIL || "OOMA Labs <portal@oomalabs.com>").trim();
  const adminEmail = (process.env.OOMA_ADMIN_EMAIL || "hello@oomalabs.com").trim();
  const siteUrl = sanitizeHttpUrl(process.env.PUBLIC_SITE_URL, "https://www.oomalabs.com").replace(/\/+$/, "");

  const messages = buildEmailsForEvent(event, payload, adminEmail, siteUrl);
  if (messages.length === 0) {
    return res.status(200).json({ ok: true, skipped: true, reason: "No valid recipients" });
  }

  const resend = new Resend(resendApiKey);

  try {
    const results = await Promise.all(
      messages.map((msg) =>
        resend.emails.send({
          from: fromAddress,
          to: msg.to,
          subject: msg.subject,
          html: msg.html,
          replyTo: msg.replyTo,
        })
      )
    );

    const rateLimited = results.some((r) => r.error && (r.error as { statusCode?: number }).statusCode === 429);
    if (rateLimited) {
      console.warn("[Resend] Daily/monthly quota reached for event:", event);
      return res.status(200).json({ ok: false, skipped: true, reason: "Quota limit reached" });
    }

    const firstErr = results.find((r) => r.error)?.error;
    if (firstErr) {
      console.error("[Resend] Send error:", firstErr);
      return res.status(502).json({ ok: false, error: firstErr.message || "Email provider error" });
    }

    return res.status(200).json({ ok: true, sent: messages.length });
  } catch (err: unknown) {
    console.error("[Resend] Unexpected dispatch failure:", err);
    return res.status(500).json({ ok: false, error: "Unexpected email dispatch failure" });
  }
}
