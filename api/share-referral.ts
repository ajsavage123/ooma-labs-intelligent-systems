import type { IncomingMessage, ServerResponse } from "http";

type VercelRequest = IncomingMessage & {
  query?: Record<string, string | string[] | undefined>;
};

type VercelResponse = ServerResponse & {
  status: (code: number) => VercelResponse;
  send: (body: string) => void;
  setHeader: (name: string, value: string) => void;
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export default function handler(req: VercelRequest, res: VercelResponse) {
  const rawCode = Array.isArray(req.query?.code) ? req.query?.code[0] : req.query?.code || "";
  const safeCode = rawCode.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40).toUpperCase();

  const siteOrigin = "https://www.oomalabs.com";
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

  <!-- Open Graph / WhatsApp / LinkedIn / Telegram -->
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

  <!-- Twitter / X -->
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

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300, s-maxage=600");
  res.status(200).send(html);
}

