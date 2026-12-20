# Supabase Auth & `/api/send-email` Turnstile CAPTCHA Setup

To move bot protection beyond client-side `assertHuman()` and in-memory serverless rate limits:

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
4. Redeploy. Once `TURNSTILE_SECRET_KEY` is set, `/api/send-email` automatically enforces server-side verification via `https://challenges.cloudflare.com/turnstile/v0/siteverify` on every public form email request.

## 4. Database Trigger Migration
Apply `supabase/migrations/20261220_enforce_client_role_trigger.sql` in **Supabase SQL Editor** to ensure:
- `trg_enforce_default_client_role` locks new `public.profiles` rows to `role = 'client'` unless inserted by an admin or `service_role`.
- `public.invoices` remains strictly read-only for clients (`SELECT` only; `INSERT`/`UPDATE`/`DELETE` restricted to admins or server webhooks using `service_role`).
