import type { IncomingMessage, ServerResponse } from "node:http";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import {
  ADMIN_ONLY_EMAIL_EVENTS,
  AUTH_CLIENT_EMAIL_EVENTS,
  PUBLIC_FORM_EMAIL_EVENTS,
  buildEmailsForEvent,
  sanitizeHttpUrl,
  type EmailEventType,
} from "./emailTemplates.js";

type VercelRequest = IncomingMessage & {
  body?: unknown;
};

type VercelResponse = ServerResponse & {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => VercelResponse;
};

const PUBLIC_IP_COOLDOWN_MS = 15_000;
const MAX_RATE_LIMIT_ENTRIES = 5_000;
const recentPublicRequests = new Map<string, number>();

const pruneRateLimitMap = (now: number) => {
  if (recentPublicRequests.size < MAX_RATE_LIMIT_ENTRIES) return;
  for (const [key, ts] of recentPublicRequests.entries()) {
    if (now - ts >= PUBLIC_IP_COOLDOWN_MS) {
      recentPublicRequests.delete(key);
    }
  }
};

const verifyTurnstileToken = async (token: string | undefined, remoteIp: string): Promise<boolean> => {
  const secret = (process.env.TURNSTILE_SECRET_KEY || "").trim();
  if (!secret) return true; // Enforced automatically once TURNSTILE_SECRET_KEY is configured in Vercel
  if (!token || token.trim().length === 0) return false;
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
    });
    if (!resp.ok) return false;
    const data = (await resp.json()) as { success?: boolean };
    return Boolean(data.success);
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

const getAllowedOrigin = (req: VercelRequest): boolean => {
  const origin = req.headers.origin;
  if (!origin) return true;
  return (
    origin === "https://www.oomalabs.com" ||
    origin === "https://oomalabs.com" ||
    origin.endsWith(".vercel.app") ||
    origin.startsWith("http://localhost:") ||
    origin.startsWith("http://127.0.0.1:")
  );
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  if (!getAllowedOrigin(req)) {
    return res.status(403).json({ ok: false, error: "Forbidden origin" });
  }

  const body = (req.body && typeof req.body === "object" ? req.body : {}) as {
    event?: EmailEventType;
    payload?: Record<string, unknown>;
    honeypot?: string;
    turnstileToken?: string;
  };

  const event = body.event;
  const payload = body.payload && typeof body.payload === "object" ? body.payload : {};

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
    if (body.honeypot && String(body.honeypot).trim().length > 0) {
      return res.status(200).json({ ok: true, skipped: true });
    }
    const clientIp = getClientIp(req);
    const ipKey = `${event}:${clientIp}`;
    const now = Date.now();
    pruneRateLimitMap(now);
    const prev = recentPublicRequests.get(ipKey) || 0;
    if (now - prev < PUBLIC_IP_COOLDOWN_MS) {
      return res.status(429).json({ ok: false, error: "Too many requests. Please wait a moment." });
    }
    const turnstileOk = await verifyTurnstileToken(body.turnstileToken, clientIp);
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
    if (userErr || !userData?.user) {
      return res.status(401).json({ ok: false, error: "Invalid session token" });
    }

    if (isAdminEvent) {
      const { data: isAdminRpc, error: rpcErr } = await supabase.rpc("is_admin");
      if (rpcErr || isAdminRpc !== true) {
        return res.status(403).json({ ok: false, error: "Administrator privileges required" });
      }
    }
  }

  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!resendApiKey) {
    console.warn("[Resend] RESEND_API_KEY is not configured; skipping email dispatch for event:", event);
    return res.status(200).json({ ok: true, skipped: true, reason: "RESEND_API_KEY not configured" });
  }

  const fromAddress = (process.env.RESEND_FROM_EMAIL || "OOMA Labs <portal@oomalabs.com>").trim();
  const adminEmail = (process.env.OOMA_ADMIN_EMAIL || "hello@oomalabs.com").trim();
  const rawOrigin = typeof req.headers.origin === "string" ? req.headers.origin : "";
  const siteUrl = sanitizeHttpUrl(process.env.PUBLIC_SITE_URL || rawOrigin, "https://www.oomalabs.com").replace(/\/+$/, "");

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
