export const getTurnstileSiteKey = (): string =>
  String(import.meta.env.VITE_TURNSTILE_SITE_KEY || "").trim();
