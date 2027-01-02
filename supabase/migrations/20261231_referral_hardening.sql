-- ==============================================================================
-- OOMA LABS — REFERRAL HARDENING MIGRATION (₹5,000 MILESTONE CREDIT MODEL)
-- Date: 2026-12-31
--
-- Hardens:
--   1. Adds one-time credit redemption columns on `public.projects`
--      (`credit_redeemed_at`, `credit_invoice_id`) so the ₹5,000 milestone
--      credit cannot be claimed on multiple invoices.
--   2. Upgrades `record_referral_from_code(...)` with:
--      - Global duplicate `referee_email` guard (across ALL projects)
--      - Global duplicate normalized 10-digit `referee_phone` guard
--      - Self-referral guard by `auth.uid()`, `email`, AND 10-digit `phone`
--      - Consistent `reward_amount = 1000` (5 verified = ₹5,000 credit)
-- ==============================================================================

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS credit_redeemed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS credit_invoice_id TEXT;

CREATE OR REPLACE FUNCTION public.record_referral_from_code(
  p_ref_code text,
  p_referee_name text,
  p_referee_company text DEFAULT '',
  p_referee_email text DEFAULT '',
  p_referee_phone text DEFAULT '',
  p_requirement_brief text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code text := upper(trim(COALESCE(p_ref_code, '')));
  v_email text := lower(trim(COALESCE(p_referee_email, '')));
  v_phone text := right(regexp_replace(COALESCE(p_referee_phone, ''), '\D', '', 'g'), 10);
  v_project public.projects%ROWTYPE;
  v_referrer_name text;
  v_referrer_email text;
  v_referrer_phone text;
  v_referral_id text;
  v_uid text := auth.uid()::text;
BEGIN
  IF v_code = '' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'missing_code');
  END IF;

  IF v_email = '' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'missing_email');
  END IF;

  -- Locate the original client's project by permanent referral_code
  SELECT * INTO v_project
  FROM public.projects
  WHERE upper(trim(COALESCE(referral_code, ''))) = v_code
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_code');
  END IF;

  -- Fetch referrer profile details
  SELECT
    COALESCE(NULLIF(name, ''), 'Client'),
    lower(trim(COALESCE(email, ''))),
    right(regexp_replace(COALESCE(phone, ''), '\D', '', 'g'), 10)
    INTO v_referrer_name, v_referrer_email, v_referrer_phone
    FROM public.profiles
    WHERE id = v_project.client_id;

  -- Block self-referrals (same auth user, same email, or same 10-digit phone)
  IF (v_uid IS NOT NULL AND v_uid = v_project.client_id)
     OR (v_referrer_email <> '' AND v_referrer_email = v_email)
     OR (length(v_phone) = 10 AND v_referrer_phone <> '' AND v_referrer_phone = v_phone) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'self_referral');
  END IF;

  -- Global duplicate email guard (across ALL projects)
  IF EXISTS (
    SELECT 1
    FROM public.referrals
    WHERE lower(trim(COALESCE(referee_email, ''))) = v_email
  ) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'duplicate');
  END IF;

  -- Global duplicate 10-digit phone guard (when provided)
  IF length(v_phone) = 10 AND EXISTS (
    SELECT 1
    FROM public.referrals
    WHERE length(regexp_replace(COALESCE(referee_phone, ''), '\D', '', 'g')) >= 10
      AND right(regexp_replace(COALESCE(referee_phone, ''), '\D', '', 'g'), 10) = v_phone
  ) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'duplicate_phone');
  END IF;

  v_referral_id := 'ref-' || floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint::text
    || '-' || substr(md5(random()::text), 1, 6);

  INSERT INTO public.referrals (
    id,
    referrer_project_id,
    referrer_name,
    referrer_email,
    referee_name,
    referee_company,
    referee_email,
    referee_phone,
    requirement_brief,
    status,
    advance_paid_inr,
    reward_amount
  )
  VALUES (
    v_referral_id,
    v_project.id,
    COALESCE(NULLIF(v_referrer_name, ''), 'Client'),
    COALESCE(v_referrer_email, ''),
    left(trim(COALESCE(NULLIF(p_referee_name, ''), 'Referred Client')), 160),
    left(trim(COALESCE(p_referee_company, '')), 160),
    left(v_email, 254),
    left(trim(COALESCE(p_referee_phone, '')), 40),
    left(trim(COALESCE(p_requirement_brief, '')), 2000),
    'under_vetting',
    0,
    1000
  );

  RETURN jsonb_build_object(
    'ok', true,
    'referral_id', v_referral_id,
    'referrer_project_id', v_project.id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_referral_from_code(text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_referral_from_code(text, text, text, text, text, text) TO anon, authenticated;
