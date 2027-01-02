import { createClient } from "@supabase/supabase-js";
import {
  ADMIN_ONLY_EMAIL_EVENTS,
  AUTH_CLIENT_EMAIL_EVENTS,
  PUBLIC_FORM_EMAIL_EVENTS,
  buildEmailsForEvent,
  escapeHtml,
  isValidEmail,
  sanitizeHttpUrl,
  type EmailEventType,
} from "../src/lib/emailTemplates";

export interface Env {
  ASSETS: { fetch: (request: Request | string) => Promise<Response> };
  ENVIRONMENT?: string;
  PUBLIC_SITE_URL?: string;
  ALLOWED_ORIGINS?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  OOMA_ADMIN_EMAIL?: string;
}

const PUBLIC_IP_COOLDOWN_MS = 15_000;
const USER_EVENT_COOLDOWN_MS = 5_000;
const MAX_RATE_LIMIT_ENTRIES = 5_000;
const MAX_BODY_BYTES = 32 * 1024;
const MAX_TOKEN_LENGTH = 2048;

const recentPublicRequests = new Map<string, number>();
const recentUserRequests = new Map<string, number>();

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  "Cross-Origin-Resource-Policy": "same-origin",
};

const jsonResponse = (data: unknown, status = 200): Response =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      ...SECURITY_HEADERS,
    },
  });

const pruneRateLimitMap = (map: Map<string, number>, ttlMs: number, now: number) => {
  if (map.size < MAX_RATE_LIMIT_ENTRIES) return;
  for (const [key, ts] of map.entries()) {
    if (now - ts >= ttlMs) map.delete(key);
  }
};

const getAllowedOrigins = (env: Env): Set<string> => {
  const origins = new Set<string>(["https://www.oomalabs.com", "https://oomalabs.com"]);
  try {
    origins.add(new URL(env.PUBLIC_SITE_URL || "https://www.oomalabs.com").origin);
  } catch {
    // Ignore malformed PUBLIC_SITE_URL
  }
  for (const extra of (env.ALLOWED_ORIGINS || "").split(",")) {
    const trimmed = extra.trim();
    if (!trimmed) continue;
    try {
      origins.add(new URL(trimmed).origin);
    } catch {
      // Ignore malformed entry
    }
  }
  if (env.ENVIRONMENT !== "production") {
    origins.add("http://localhost:8080");
    origins.add("http://127.0.0.1:8080");
    origins.add("http://localhost:5173");
    origins.add("http://127.0.0.1:5173");
  }
  return origins;
};

const isAllowedOrigin = (request: Request, env: Env): boolean => {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const parsed = new URL(origin).origin;
    if (parsed === new URL(request.url).origin) return true;
    return getAllowedOrigins(env).has(parsed);
  } catch {
    return false;
  }
};

const verifyTurnstileToken = async (
  env: Env,
  token: string | undefined,
  remoteIp: string
): Promise<boolean> => {
  const secret = (env.TURNSTILE_SECRET_KEY || "").trim();
  if (!secret) return true; // Enforced automatically once TURNSTILE_SECRET_KEY secret is set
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

const handleShareReferral = (rawCode: string, env: Env): Response => {
  const safeCode = rawCode.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40).toUpperCase();
  const siteOrigin = sanitizeHttpUrl(env.PUBLIC_SITE_URL, "https://www.oomalabs.com").replace(/\/+$/, "");
  const shareUrl = safeCode
    ? `${siteOrigin}/invite/${encodeURIComponent(safeCode)}`
    : `${siteOrigin}/free-quotation`;
  const targetUrl = safeCode
    ? `${siteOrigin}/free-quotation?ref=${encodeURIComponent(safeCode)}`
    : `${siteOrigin}/free-quotation`;
  const imageUrl = `${siteOrigin}/referral-share.png`;

  const title = safeCode
    ? `You're invited to OOMA Labs (Code: ${safeCode})`
    : "You're invited to build with OOMA Labs";
  const description = safeCode
    ? `Start your website, mobile app, or AI project with OOMA Labs. Use referral code ${safeCode} to get started with a free quotation.`
    : "Start your website, mobile app, or AI project with OOMA Labs and claim a free quotation.";

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="OOMA Labs" />
  <meta property="og:url" content="${escapeHtml(shareUrl)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${escapeHtml(imageUrl)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(imageUrl)}" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(imageUrl)}" />

  <meta http-equiv="refresh" content="0; url=${escapeHtml(targetUrl)}" />
  <script>window.location.replace(${JSON.stringify(targetUrl)});</script>
</head>
<body style="background:#09090b;color:#ffffff;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center;">
  <div>
    <img src="${escapeHtml(imageUrl)}" alt="OOMA Labs Referral Reward" style="max-width:280px;width:100%;border-radius:16px;background:#fff;padding:12px;margin-bottom:16px;" />
    <h1 style="font-size:20px;margin:0 0 8px;">${escapeHtml(title)}</h1>
    <p style="font-size:14px;color:#a1a1aa;margin:0 0 16px;">Redirecting you to OOMA Labs...</p>
    <a href="${escapeHtml(targetUrl)}" style="display:inline-block;background:#ffffff;color:#09090b;padding:10px 20px;border-radius:999px;font-weight:600;text-decoration:none;font-size:14px;">Continue</a>
  </div>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=600",
      ...SECURITY_HEADERS,
    },
  });
};

const handleSendEmail = async (request: Request, env: Env): Promise<Response> => {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  if (!isAllowedOrigin(request, env)) {
    return jsonResponse({ ok: false, error: "Forbidden origin" }, 403);
  }

  const rawText = await request.text();
  if (rawText.length > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: "Payload too large" }, 413);
  }

  let parsedBody: Record<string, unknown> = {};
  if (rawText) {
    try {
      const candidate = JSON.parse(rawText);
      if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
        parsedBody = candidate as Record<string, unknown>;
      }
    } catch {
      return jsonResponse({ ok: false, error: "Invalid JSON payload" }, 400);
    }
  }

  const event = typeof parsedBody.event === "string" ? (parsedBody.event as EmailEventType) : undefined;
  const payload: Record<string, unknown> =
    parsedBody.payload && typeof parsedBody.payload === "object" && !Array.isArray(parsedBody.payload)
      ? { ...(parsedBody.payload as Record<string, unknown>) }
      : {};
  const honeypot = typeof parsedBody.honeypot === "string" ? parsedBody.honeypot.slice(0, 512) : "";
  const turnstileToken =
    typeof parsedBody.turnstileToken === "string"
      ? parsedBody.turnstileToken.slice(0, MAX_TOKEN_LENGTH)
      : undefined;

  if (!event) {
    return jsonResponse({ ok: false, error: "Missing email event" }, 400);
  }

  const isAdminEvent = ADMIN_ONLY_EMAIL_EVENTS.has(event);
  const isClientEvent = AUTH_CLIENT_EMAIL_EVENTS.has(event);
  const isPublicEvent = PUBLIC_FORM_EMAIL_EVENTS.has(event);

  if (!isAdminEvent && !isClientEvent && !isPublicEvent) {
    return jsonResponse({ ok: false, error: "Unsupported email event" }, 400);
  }

  if (isPublicEvent) {
    if (honeypot.trim().length > 0) {
      return jsonResponse({ ok: true, skipped: true }, 200);
    }
    const clientIp = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const ipKey = `${event}:${clientIp}`;
    const now = Date.now();
    pruneRateLimitMap(recentPublicRequests, PUBLIC_IP_COOLDOWN_MS, now);
    const prev = recentPublicRequests.get(ipKey) || 0;
    if (now - prev < PUBLIC_IP_COOLDOWN_MS) {
      return jsonResponse({ ok: false, error: "Too many requests. Please wait a moment." }, 429);
    }
    const turnstileOk = await verifyTurnstileToken(env, turnstileToken, clientIp);
    if (!turnstileOk) {
      return jsonResponse({ ok: false, error: "Bot verification failed. Please retry." }, 403);
    }
    recentPublicRequests.set(ipKey, now);
  }

  if (isAdminEvent || isClientEvent) {
    const authHeader = request.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return jsonResponse({ ok: false, error: "Authentication required" }, 401);
    }

    const supabaseUrl = (env.SUPABASE_URL || "").trim();
    const supabaseAnonKey = (env.SUPABASE_ANON_KEY || "").trim();
    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse({ ok: false, error: "Auth verifier unavailable" }, 503);
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    const authUser = userData?.user;
    if (userErr || !authUser) {
      return jsonResponse({ ok: false, error: "Invalid session token" }, 401);
    }

    const { data: isAdminRpc, error: rpcErr } = await supabase.rpc("is_admin");
    const isAdmin = !rpcErr && isAdminRpc === true;

    if (isAdminEvent && !isAdmin) {
      return jsonResponse({ ok: false, error: "Administrator privileges required" }, 403);
    }

    if (isClientEvent && !isAdmin) {
      const userEmail = (authUser.email || "").trim().toLowerCase();
      const claimedEmail = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
      if (!isValidEmail(userEmail)) {
        return jsonResponse({ ok: false, error: "Verified account email required" }, 403);
      }
      if (claimedEmail && claimedEmail !== userEmail) {
        return jsonResponse({ ok: false, error: "Cannot send client notifications for another account" }, 403);
      }
      payload.email = userEmail;
      if (event === "referral_submitted") {
        payload.referrerEmail = userEmail;
      }

      const userKey = `${authUser.id}:${event}`;
      const now = Date.now();
      pruneRateLimitMap(recentUserRequests, USER_EVENT_COOLDOWN_MS, now);
      const prev = recentUserRequests.get(userKey) || 0;
      if (now - prev < USER_EVENT_COOLDOWN_MS) {
        return jsonResponse({ ok: false, error: "Too many requests. Please wait a moment." }, 429);
      }
      recentUserRequests.set(userKey, now);
    }
  }

  const resendApiKey = (env.RESEND_API_KEY || "").trim();
  if (!resendApiKey) {
    console.log(JSON.stringify({ level: "warn", msg: "RESEND_API_KEY not configured; skipping", event }));
    return jsonResponse({ ok: true, skipped: true, reason: "RESEND_API_KEY not configured" }, 200);
  }

  const fromAddress = (env.RESEND_FROM_EMAIL || "OOMA Labs <portal@oomalabs.com>").trim();
  const adminEmail = (env.OOMA_ADMIN_EMAIL || "hello@oomalabs.com").trim();
  const siteUrl = sanitizeHttpUrl(env.PUBLIC_SITE_URL, "https://www.oomalabs.com").replace(/\/+$/, "");

  const messages = buildEmailsForEvent(event, payload, adminEmail, siteUrl);
  if (messages.length === 0) {
    return jsonResponse({ ok: true, skipped: true, reason: "No valid recipients" }, 200);
  }

  try {
    const responses = await Promise.all(
      messages.map(async (msg) => {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromAddress,
            to: msg.to,
            subject: msg.subject,
            html: msg.html,
            ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
          }),
          signal: AbortSignal.timeout(10_000),
        });
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        return { ok: res.ok, status: res.status, message: body.message };
      })
    );

    if (responses.some((r) => r.status === 429)) {
      console.log(JSON.stringify({ level: "warn", msg: "Resend quota limit reached", event }));
      return jsonResponse({ ok: false, skipped: true, reason: "Quota limit reached" }, 200);
    }

    const firstErr = responses.find((r) => !r.ok);
    if (firstErr) {
      console.log(JSON.stringify({ level: "error", msg: "Resend send error", event, status: firstErr.status }));
      return jsonResponse({ ok: false, error: firstErr.message || "Email provider error" }, 502);
    }

    console.log(JSON.stringify({ level: "info", msg: "Email dispatched", event, sent: messages.length }));
    return jsonResponse({ ok: true, sent: messages.length }, 200);
  } catch (err) {
    console.log(JSON.stringify({ level: "error", msg: "Unexpected email dispatch failure", error: String(err) }));
    return jsonResponse({ ok: false, error: "Unexpected email dispatch failure" }, 500);
  }
};

const PRIVATE_ROUTE_PREFIXES = ["/portal", "/oomaadmin", "/admin", "/workspace", "/login"];

const isPrivateRoute = (pathname: string): boolean =>
  PRIVATE_ROUTE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Canonical host redirect once custom domain is attached to Cloudflare
    if (url.hostname === "oomalabs.com") {
      url.hostname = "www.oomalabs.com";
      return Response.redirect(url.toString(), 301);
    }

    if (url.pathname === "/api/send-email") {
      return handleSendEmail(request, env);
    }

    if (url.pathname === "/api/share-referral") {
      return handleShareReferral(url.searchParams.get("code") || "", env);
    }

    if (url.pathname.startsWith("/invite/")) {
      const code = decodeURIComponent(url.pathname.slice("/invite/".length));
      return handleShareReferral(code, env);
    }

    const assetResponse = await env.ASSETS.fetch(request);

    // Enforce no-store + noindex on private SPA routes (Workers SPA fallback otherwise uses /index.html headers)
    if (isPrivateRoute(url.pathname)) {
      const headers = new Headers(assetResponse.headers);
      headers.set("Cache-Control", "no-store");
      headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      return new Response(assetResponse.body, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers,
      });
    }

    return assetResponse;
  },
};
