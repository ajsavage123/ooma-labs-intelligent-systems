# Cloudflare Workers Standby Failover Runbook

This project runs on **Vercel** (`https://www.oomalabs.com`) by default.  
**Cloudflare Workers (`ooma-labs-web`)** is pre-deployed as a hot standby at:

- **Standby URL:** `https://ooma-labs-web.oomalabs.workers.dev`
- **Cloudflare Account:** `oomalabs@gmail.com` (`c9448c689ca551c055fc57f1c4edd074`)
- **Config files:** `wrangler.jsonc`, `worker/index.ts`, `public/_headers`

## 1. Keep Standby in Sync (after major releases)

```bash
npm run build
npx wrangler deploy
```

## 2. One-Time Secrets (set once, never commit)

```bash
npx wrangler secret put SUPABASE_URL       # already synced
npx wrangler secret put SUPABASE_ANON_KEY  # already synced
npx wrangler secret put RESEND_API_KEY     # add so /api/send-email sends real emails
npx wrangler secret put TURNSTILE_SECRET_KEY # optional (if Turnstile is enabled)
```

*(Note: Google Sign-In on `https://www.oomalabs.com` requires NO Google Console change during failover because the origin stays identical. If you want to test Google Sign-In on the standby `*.workers.dev` URL beforehand, add `https://ooma-labs-web.oomalabs.workers.dev` under Authorised JavaScript origins in Google Cloud Console.)*

## 3. Emergency Failover Steps (when Vercel hits free quota)

1. **Add `oomalabs.com` zone in Cloudflare** (Free plan).
2. **Verify ALL DNS records match Namecheap before switching nameservers** (critical so email doesn't break):
   - **Zoho Mail MX:**
     - `MX 10` `mx.zoho.in`
     - `MX 20` `mx2.zoho.in`
     - `MX 50` `mx3.zoho.in`
   - **TXT records:**
     - `v=spf1 include:zoho.in ~all`
     - `zoho-verification=zb60922911.zmverify.zoho.in`
     - `google-site-verification=Rnp1SyAOXRMLm-YWt11cB0mk-CEGpimw9MMenRLS3Po`
     - *(plus any Resend DKIM/SPF/`_dmarc` records currently in Namecheap)*
3. **Update the 2 nameservers at Namecheap** to the 2 Cloudflare nameservers shown by Cloudflare.
4. **Attach Custom Domains to `ooma-labs-web` Worker** (Workers & Pages → `ooma-labs-web` → Settings → Domains & Routes → Add Custom Domain):
   - `www.oomalabs.com`
   - `oomalabs.com` *(automatically `301`-redirects to `https://www.oomalabs.com` inside `worker/index.ts`)*
5. **Verify live:**
   - `https://www.oomalabs.com/` loads with `COOP: same-origin-allow-popups`, `HSTS`, `CSP`
   - `https://www.oomalabs.com/portal` returns `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow, noarchive`
   - `https://www.oomalabs.com/invite/TEST123` renders Open Graph tags
   - Google Sign-In works and Zoho Mail receives emails.
