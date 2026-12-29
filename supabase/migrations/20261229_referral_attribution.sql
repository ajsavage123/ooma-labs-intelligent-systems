-- ==============================================================================
-- OOMA LABS — END-TO-END REFERRAL ATTRIBUTION MIGRATION
-- Date: 2026-12-29
--
-- Fixes:
--   1. Adds permanent `referral_code` column on `public.projects` (so codes
--      never change on refresh) with a case-insensitive unique index.
--   2. Backfills existing projects using the exact deterministic format
--      `OOMA-<FIRST4>-<LAST4>`.
--   3. Adds `record_referral_from_code(...)` SECURITY DEFINER RPC so when a
--      friend signs up / completes onboarding OR submits a quotation using
--      `?ref=CODE`, a `under_vetting` referral row is automatically created
--      under the original client — with built-in self-referral & duplicate
--      email guards.
-- ==============================================================================

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS referral_code TEXT;

-- Backfill existing projects deterministically so previously shared links keep working
UPDATE public.projects
SET referral_code = 'OOMA-'
  || COALESCE(NULLIF(upper(left(regexp_replace(COALESCE(company, 'CLIENT'), '[^A-Za-z0-9]', '', 'g'), 4)), ''), 'CLNT')
  || '-'
  || upper(right(id, 4))
WHERE referral_code IS NULL OR trim(referral_code) = '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_referral_code_unique
  ON public.projects (upper(referral_code))
  WHERE referral_code IS NOT NULL AND trim(referral_code) <> '';

-- Auto-record a referral lead under the referring client's project when a friend
-- uses their referral code during onboarding or free-quotation submission.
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
  v_project public.projects%ROWTYPE;
  v_referrer_name text;
  v_referrer_email text;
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
  SELECT COALESCE(NULLIF(name, ''), 'Client'), lower(trim(COALESCE(email, '')))
    INTO v_referrer_name, v_referrer_email
    FROM public.profiles
    WHERE id = v_project.client_id;

  -- Block self-referrals (same auth user or same email)
  IF (v_uid IS NOT NULL AND v_uid = v_project.client_id)
     OR (v_referrer_email <> '' AND v_referrer_email = v_email) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'self_referral');
  END IF;

  -- Block duplicate referrals of the same email under this referrer project
  IF EXISTS (
    SELECT 1
    FROM public.referrals
    WHERE referrer_project_id = v_project.id
      AND lower(trim(COALESCE(referee_email, ''))) = v_email
  ) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'duplicate');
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

