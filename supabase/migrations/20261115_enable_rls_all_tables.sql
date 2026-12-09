-- ==============================================================================
-- OOMA LABS INTELLIGENT SYSTEMS: PRODUCTION DATABASE RLS & SECURITY MIGRATION
-- Migration Date: 2026-11-15
-- Target: Supabase PostgreSQL (kopoxlalsumwxtedvucn.supabase.co)
-- ==============================================================================

-- 1. Enable Row Level Security (RLS) on all 8 tables
ALTER TABLE IF EXISTS public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.live_urls ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.support_tickets ENABLE ROW LEVEL SECURITY;

-- 2. Drop any legacy/permissive policies
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Allow anon all" ON public.projects;
DROP POLICY IF EXISTS "Admins full access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins full access to projects" ON public.projects;
DROP POLICY IF EXISTS "Clients read own projects" ON public.projects;
DROP POLICY IF EXISTS "Clients update own projects" ON public.projects;
DROP POLICY IF EXISTS "Admins full access to milestones" ON public.milestones;
DROP POLICY IF EXISTS "Clients read own project milestones" ON public.milestones;
DROP POLICY IF EXISTS "Admins full access to live_urls" ON public.live_urls;
DROP POLICY IF EXISTS "Clients read own project live_urls" ON public.live_urls;
DROP POLICY IF EXISTS "Admins full access to invoices" ON public.invoices;
DROP POLICY IF EXISTS "Clients read own project invoices" ON public.invoices;
DROP POLICY IF EXISTS "Clients update own project invoices (simulation pay)" ON public.invoices;
DROP POLICY IF EXISTS "Admins full access to support_tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "Clients access own project tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "Admins full access to comments" ON public.comments;
DROP POLICY IF EXISTS "Project members access comments" ON public.comments;
DROP POLICY IF EXISTS "Admins full access to ratings" ON public.ratings;
DROP POLICY IF EXISTS "Clients submit project ratings" ON public.ratings;
DROP POLICY IF EXISTS "Admins full access to referrals" ON public.referrals;
DROP POLICY IF EXISTS "Clients read own referrals" ON public.referrals;
DROP POLICY IF EXISTS "Clients insert own referrals" ON public.referrals;

-- ==============================================================================
-- 3. PROFILES POLICIES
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

-- Admins have full access to manage all profiles
CREATE POLICY "Admins full access to profiles" ON public.profiles FOR ALL 
  USING (public.is_admin());

-- Authenticated users can read their own profile row
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT 
  USING (id = auth.uid()::text);

-- Authenticated users can update safe fields of their own profile row (role locked)
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE 
  USING (id = auth.uid()::text)
  WITH CHECK (id = auth.uid()::text AND role = public.get_my_profile_role());

-- ==============================================================================
-- 4. PROJECTS POLICIES
-- ==============================================================================
-- Admins have full access to manage all projects
CREATE POLICY "Admins full access to projects" ON public.projects FOR ALL 
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid()::text AND role = 'admin'));

-- Clients can only read projects where they are the assigned client
CREATE POLICY "Clients read own projects" ON public.projects FOR SELECT 
  USING (client_id = auth.uid()::text);

-- Clients can update their own project settings
CREATE POLICY "Clients update own projects" ON public.projects FOR UPDATE 
  USING (client_id = auth.uid()::text);

-- ==============================================================================
-- 5. MILESTONES & DELIVERABLES POLICIES
-- ==============================================================================
CREATE POLICY "Admins full access to milestones" ON public.milestones FOR ALL 
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid()::text AND role = 'admin'));

CREATE POLICY "Clients read own project milestones" ON public.milestones FOR SELECT 
  USING (EXISTS (SELECT 1 FROM public.projects WHERE projects.id = milestones.project_id AND projects.client_id = auth.uid()::text));

-- ==============================================================================
-- 6. LIVE & STAGING URLS POLICIES
-- ==============================================================================
CREATE POLICY "Admins full access to live_urls" ON public.live_urls FOR ALL 
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid()::text AND role = 'admin'));

CREATE POLICY "Clients read own project live_urls" ON public.live_urls FOR SELECT 
  USING (EXISTS (SELECT 1 FROM public.projects WHERE projects.id = live_urls.project_id AND projects.client_id = auth.uid()::text));

-- ==============================================================================
-- 7. INVOICES & BILLING POLICIES
-- ==============================================================================
CREATE POLICY "Admins full access to invoices" ON public.invoices FOR ALL 
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid()::text AND role = 'admin'));

CREATE POLICY "Clients read own project invoices" ON public.invoices FOR SELECT 
  USING (EXISTS (SELECT 1 FROM public.projects WHERE projects.id = invoices.project_id AND projects.client_id = auth.uid()::text));

CREATE POLICY "Clients update own project invoices (simulation pay)" ON public.invoices FOR UPDATE 
  USING (EXISTS (SELECT 1 FROM public.projects WHERE projects.id = invoices.project_id AND projects.client_id = auth.uid()::text));

-- ==============================================================================
-- 8. SUPPORT TICKETS POLICIES
-- ==============================================================================
CREATE POLICY "Admins full access to support_tickets" ON public.support_tickets FOR ALL 
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid()::text AND role = 'admin'));

CREATE POLICY "Clients access own project tickets" ON public.support_tickets FOR ALL 
  USING (EXISTS (SELECT 1 FROM public.projects WHERE projects.id = support_tickets.project_id AND projects.client_id = auth.uid()::text));

-- ==============================================================================
-- 9. COMMENTS & MESSAGES POLICIES
-- ==============================================================================
CREATE POLICY "Admins full access to comments" ON public.comments FOR ALL 
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid()::text AND role = 'admin'));

CREATE POLICY "Project members access comments" ON public.comments FOR ALL 
  USING (EXISTS (SELECT 1 FROM public.projects WHERE projects.id = comments.project_id AND projects.client_id = auth.uid()::text));

-- ==============================================================================
-- 10. RATINGS & REVIEWS POLICIES
-- ==============================================================================
CREATE POLICY "Admins full access to ratings" ON public.ratings FOR ALL 
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid()::text AND role = 'admin'));

CREATE POLICY "Clients submit project ratings" ON public.ratings FOR ALL 
  USING (EXISTS (SELECT 1 FROM public.projects WHERE projects.id = ratings.project_id AND projects.client_id = auth.uid()::text));

-- ==============================================================================
-- 11. REFERRALS TABLE & POLICIES (5-CLIENT VIP REWARD SYSTEM)
-- ==============================================================================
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
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid()::text AND role = 'admin'));

CREATE POLICY "Clients read own referrals" ON public.referrals FOR SELECT 
  USING (EXISTS (SELECT 1 FROM public.projects WHERE projects.id = referrals.referrer_project_id AND projects.client_id = auth.uid()::text));

CREATE POLICY "Clients insert own referrals" ON public.referrals FOR INSERT 
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects WHERE projects.id = referrals.referrer_project_id AND projects.client_id = auth.uid()::text));

