# Supabase Auth & `/api/send-email` Turnstile CAPTCHA Setup

`/api/send-email` public form events (`partner_application`, `freelancer_application`, `quotation_request`) enforce Turnstile server-side whenever `TURNSTILE_SECRET_KEY` is set. The frontend forms render the Cloudflare widget automatically once `VITE_TURNSTILE_SITE_KEY` is configured. Without `TURNSTILE_SECRET_KEY`, only the in-memory IP cooldown and honeypot checks apply (note: serverless instances do not share memory, so also enable Vercel WAF / Bot Protection for production-grade throttling).

## 1. Create a Cloudflare Turnstile Widget
1. Go to Cloudflare Dashboard → **Turnstile** → **Add widget**.
2. Add allowed hostnames: `oomalabs.com`, `www.oomalabs.com`, and `localhost` (for local testing).
3. Select **Managed** mode and copy the **Site Key** and **Secret Key**.

## 2. Enable CAPTCHA in Supabase Auth
1. Open **Supabase Dashboard** → **Project Settings** → **Authentication** → **Bot and Abuse Protection**.
2. Toggle **Enable CAPTCHA protection**.
3. Provider: **Turnstile by Cloudflare**.
4. Paste your **Secret Key** and click **Save**.

## 3. Enable Turnstile on `/api/send-email` (Vercel)
1. Open **Vercel Project Settings** → **Environment Variables**.
2. Add `TURNSTILE_SECRET_KEY` = your Cloudflare Turnstile Secret Key (Production + Preview).
3. Add `VITE_TURNSTILE_SITE_KEY` = your Cloudflare Turnstile Site Key.
4. Add `PUBLIC_SITE_URL` = `https://www.oomalabs.com` (used for canonical links in emails and the origin allowlist).
5. Optional: `ALLOWED_ORIGINS` = comma-separated list of additional exact origins (e.g. a Vercel preview URL). `*.vercel.app` origins are NOT allowed by default.
6. Redeploy. Once `TURNSTILE_SECRET_KEY` is set, every public form email request without a valid Turnstile token is rejected with `403`.

## 4. Email API authorization model
- Public events: Turnstile + honeypot + per-IP cooldown.
- Client events (`onboarding_welcome`, `referral_submitted`, `ticket_created`, `ticket_client_reply`, `rating_submitted`): require a valid Supabase session; the server forces the recipient to the authenticated user's email (admins may send onboarding emails to newly provisioned clients). Per-user event cooldown applies.
- Admin events (`project_assigned`, `stage_completed`, `live_url_published`, `referral_verified`, `referral_advance_paid`, `vip_card_unlocked`, `invoice_issued`, `payment_receipt`, `ticket_updated`): require a valid Supabase session whose profile role is `admin` (checked via the `is_admin()` RPC).

## 5. Database Trigger Migration
Apply `supabase/migrations/20261220_enforce_client_role_trigger.sql` and `supabase/migrations/20261226_production_hardening.sql` in **Supabase SQL Editor** to ensure:
- `trg_enforce_default_client_role` locks new `public.profiles` rows to `role = 'client'` unless inserted by an admin or `service_role`.
- `public.invoices` remains strictly read-only for clients (`SELECT` only; `INSERT`/`UPDATE`/`DELETE` restricted to admins or server webhooks using `service_role`).
- `public.provision_client_workspace(...)` and `public.append_ticket_update(...)` are the only client write paths for onboarding and ticket replies.
