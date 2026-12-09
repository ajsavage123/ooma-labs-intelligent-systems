-- ==============================================================================
-- OOMA LABS INTELLIGENT SYSTEMS: ADMIN RPC & PROFILE ROLE-ESCALATION LOCK
-- Migration Date: 2026-12-09
-- Fixes:
--   1. Server-side public.is_admin() RPC using auth.uid()::text for TEXT primary key
--   2. Prevent authenticated users from escalating their own profiles.role to 'admin'
--   3. Ensure public.referrals exists with RLS enabled and scoped policies
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()::text AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_profile_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT role FROM public.profiles
  WHERE id = auth.uid()::text
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_my_profile_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_profile_role() TO authenticated;

DROP POLICY IF EXISTS "Admins full access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users insert own profile on signup" ON public.profiles;

CREATE POLICY "Admins full access to profiles" ON public.profiles FOR ALL
  USING (public.is_admin());

CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE
  USING (id = auth.uid()::text)
  WITH CHECK (id = auth.uid()::text AND role = public.get_my_profile_role());

CREATE POLICY "Users insert own profile on signup" ON public.profiles FOR INSERT
  WITH CHECK (id = auth.uid()::text AND role = 'client');

CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  referrer_name TEXT NOT NULL,
  referrer_email TEXT NOT NULL,
  referee_name TEXT NOT NULL,
  referee_email TEXT NOT NULL,
  referee_company TEXT DEFAULT '',
  referee_phone TEXT DEFAULT '',
  requirement_brief TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'under_vetting' CHECK (status IN ('under_vetting', 'requirement_verified', 'advance_paid', 'verified_client', 'rejected')),
  advance_paid_inr NUMERIC DEFAULT 0,
  reward_amount NUMERIC DEFAULT 1000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins full access to referrals" ON public.referrals;
DROP POLICY IF EXISTS "Clients read own referrals" ON public.referrals;
DROP POLICY IF EXISTS "Clients insert own referrals" ON public.referrals;

CREATE POLICY "Admins full access to referrals" ON public.referrals FOR ALL
  USING (public.is_admin());

CREATE POLICY "Clients read own referrals" ON public.referrals FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = referrals.referrer_project_id AND p.client_id = auth.uid()::text));

CREATE POLICY "Clients insert own referrals" ON public.referrals FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = referrals.referrer_project_id AND p.client_id = auth.uid()::text));
