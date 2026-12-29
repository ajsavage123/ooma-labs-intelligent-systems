-- ==============================================================================
-- OOMA LABS INTELLIGENT SYSTEMS - CLIENT PORTAL DATABASE SCHEMA
-- Target Engine: PostgreSQL / Supabase
-- Currency: Indian Rupee (INR / ₹)
--
-- NOTE: Canonical baseline schema. In production, apply the SQL files in
-- `supabase/migrations/` in order — `20261226_production_hardening.sql` is
-- authoritative for RLS policies, field-enforcement triggers, and RPCs.
-- Kept in sync with those migrations.
-- ==============================================================================

-- 1. Profiles Table (Admins & Clients)
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  company TEXT NOT NULL,
  title TEXT,
  phone TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('admin', 'client', 'engineer')),
  onboarded BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Projects Table
CREATE TABLE IF NOT EXISTS public.projects (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  summary TEXT,
  tier TEXT NOT NULL DEFAULT 'Strategic Engineering',
  overall_progress INTEGER NOT NULL DEFAULT 0 CHECK (overall_progress >= 0 AND overall_progress <= 100),
  status TEXT NOT NULL DEFAULT 'in_development' CHECK (status IN (
    'in_development', 'sprint_planning', 'uat_testing', 'live_production', 'maintenance',
    'in_testing', 'live_deployed', 'paused', 'completed', 'archived'
  )),
  start_date TEXT NOT NULL,
  target_launch_date TEXT NOT NULL,
  tech_stack TEXT[] DEFAULT '{}',
  lead_name TEXT DEFAULT 'Arjun Mehta',
  lead_role TEXT DEFAULT 'Lead Systems Architect (OOMA Labs Hyderabad)',
  lead_email TEXT DEFAULT 'arjun@oomalabs.com',
  lead_avatar TEXT DEFAULT 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Milestones / Sprint Stages Table
CREATE TABLE IF NOT EXISTS public.milestones (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('completed', 'in_progress', 'pending')),
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  due_date TEXT NOT NULL,
  completed_date TEXT,
  deliverables TEXT[] DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. Live Deployment URLs Table
CREATE TABLE IF NOT EXISTS public.live_urls (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN (
    'production', 'staging', 'figma', 'api_docs', 'mobile_preview', 'design', 'github'
  )),
  status TEXT NOT NULL DEFAULT 'live' CHECK (status IN (
    'live', 'deploying', 'offline', 'internal', 'maintenance'
  )),
  uptime TEXT DEFAULT '99.9%',
  last_deployed TEXT DEFAULT 'Recently',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Invoices & Indian Payments Table (INR / ₹)
CREATE TABLE IF NOT EXISTS public.invoices (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL UNIQUE,
  milestone_title TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  gst_sac TEXT DEFAULT '998314',
  issue_date TEXT NOT NULL,
  due_date TEXT NOT NULL,
  paid_date TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('paid', 'pending', 'overdue', 'processing')),
  payment_method TEXT,
  razorpay_payment_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Sprint Discussion & Comments Table
CREATE TABLE IF NOT EXISTS public.comments (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL DEFAULT 'client',
  author_avatar TEXT,
  message TEXT NOT NULL,
  is_pinned BOOLEAN DEFAULT FALSE,
  attachments JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. Client Performance Ratings Table
CREATE TABLE IF NOT EXISTS public.ratings (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  overall_score INTEGER NOT NULL CHECK (overall_score >= 1 AND overall_score <= 5),
  engineering_quality INTEGER NOT NULL,
  communication INTEGER NOT NULL,
  velocity INTEGER NOT NULL,
  ui_ux_design INTEGER NOT NULL,
  feedback_text TEXT NOT NULL,
  author_name TEXT NOT NULL,
  client_recommendation BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. Support Tickets Table
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  ticket_number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'bug', 'change_request', 'infra_scaling', 'billing', 'general',
    'feature', 'security', 'general_inquiry'
  )),
  priority TEXT NOT NULL CHECK (priority IN ('critical', 'high', 'medium', 'low', 'urgent')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  assigned_engineer TEXT DEFAULT 'Arjun Mehta (Lead Systems Architect)',
  updates JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. Referrals Table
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

-- 10. Quotation Leads Table
CREATE TABLE IF NOT EXISTS public.quotations (
  id TEXT PRIMARY KEY DEFAULT ('quo-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
  contact_name TEXT NOT NULL,
  company_name TEXT DEFAULT '',
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  project_category TEXT DEFAULT '',
  requirement_scope TEXT DEFAULT '',
  budget_range TEXT DEFAULT '',
  timeline TEXT DEFAULT '',
  referral_code TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'contacted', 'converted', 'archived')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Canonical policies (kept in sync with 20261226_production_hardening.sql)
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_urls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;

-- Helper function to check if the caller has an admin role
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

-- Helper function to lock role changes during self-profile updates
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

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
REVOKE ALL ON FUNCTION public.get_my_profile_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_profile_role() TO authenticated;

-- PROFILES
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid()::text = id OR public.is_admin());
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid()::text = id)
  WITH CHECK (auth.uid()::text = id AND role = public.get_my_profile_role());
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid()::text = id AND role = 'client');
CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- PROJECTS
DROP POLICY IF EXISTS "projects_select_own_or_admin" ON public.projects;
DROP POLICY IF EXISTS "projects_admin_all" ON public.projects;
CREATE POLICY "projects_select_own_or_admin" ON public.projects
  FOR SELECT USING (client_id = auth.uid()::text OR public.is_admin());
CREATE POLICY "projects_admin_all" ON public.projects
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- MILESTONES
DROP POLICY IF EXISTS "milestones_select_own_or_admin" ON public.milestones;
DROP POLICY IF EXISTS "milestones_admin_all" ON public.milestones;
CREATE POLICY "milestones_select_own_or_admin" ON public.milestones
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = milestones.project_id
        AND (p.client_id = auth.uid()::text OR public.is_admin())
    )
  );
CREATE POLICY "milestones_admin_all" ON public.milestones
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- LIVE URLS
DROP POLICY IF EXISTS "live_urls_select_own_or_admin" ON public.live_urls;
DROP POLICY IF EXISTS "live_urls_admin_all" ON public.live_urls;
CREATE POLICY "live_urls_select_own_or_admin" ON public.live_urls
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = live_urls.project_id
        AND (p.client_id = auth.uid()::text OR public.is_admin())
    )
  );
CREATE POLICY "live_urls_admin_all" ON public.live_urls
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- INVOICES
DROP POLICY IF EXISTS "invoices_select_own_or_admin" ON public.invoices;
DROP POLICY IF EXISTS "invoices_admin_all" ON public.invoices;
CREATE POLICY "invoices_select_own_or_admin" ON public.invoices
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = invoices.project_id
        AND (p.client_id = auth.uid()::text OR public.is_admin())
    )
  );
CREATE POLICY "invoices_admin_all" ON public.invoices
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- COMMENTS
DROP POLICY IF EXISTS "comments_select_own_or_admin" ON public.comments;
DROP POLICY IF EXISTS "comments_insert_own" ON public.comments;
DROP POLICY IF EXISTS "comments_admin_all" ON public.comments;
CREATE POLICY "comments_select_own_or_admin" ON public.comments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = comments.project_id
        AND (p.client_id = auth.uid()::text OR public.is_admin())
    )
  );
CREATE POLICY "comments_insert_own" ON public.comments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = comments.project_id
        AND p.client_id = auth.uid()::text
    )
  );
CREATE POLICY "comments_admin_all" ON public.comments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- RATINGS
DROP POLICY IF EXISTS "ratings_select_own_or_admin" ON public.ratings;
DROP POLICY IF EXISTS "ratings_insert_own" ON public.ratings;
DROP POLICY IF EXISTS "ratings_admin_all" ON public.ratings;
CREATE POLICY "ratings_select_own_or_admin" ON public.ratings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = ratings.project_id
        AND (p.client_id = auth.uid()::text OR public.is_admin())
    )
  );
CREATE POLICY "ratings_insert_own" ON public.ratings
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = ratings.project_id
        AND p.client_id = auth.uid()::text
    )
  );
CREATE POLICY "ratings_admin_all" ON public.ratings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- SUPPORT TICKETS
DROP POLICY IF EXISTS "support_tickets_select_own_or_admin" ON public.support_tickets;
DROP POLICY IF EXISTS "support_tickets_insert_own" ON public.support_tickets;
DROP POLICY IF EXISTS "support_tickets_admin_all" ON public.support_tickets;
CREATE POLICY "support_tickets_select_own_or_admin" ON public.support_tickets
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = support_tickets.project_id
        AND (p.client_id = auth.uid()::text OR public.is_admin())
    )
  );
CREATE POLICY "support_tickets_insert_own" ON public.support_tickets
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = support_tickets.project_id
        AND p.client_id = auth.uid()::text
    )
  );
CREATE POLICY "support_tickets_admin_all" ON public.support_tickets
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- REFERRALS
DROP POLICY IF EXISTS "referrals_select_own_or_admin" ON public.referrals;
DROP POLICY IF EXISTS "referrals_insert_own" ON public.referrals;
DROP POLICY IF EXISTS "referrals_admin_all" ON public.referrals;
CREATE POLICY "referrals_select_own_or_admin" ON public.referrals
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = referrals.referrer_project_id
        AND (p.client_id = auth.uid()::text OR public.is_admin())
    )
  );
CREATE POLICY "referrals_insert_own" ON public.referrals
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = referrals.referrer_project_id
        AND p.client_id = auth.uid()::text
    )
  );
CREATE POLICY "referrals_admin_all" ON public.referrals
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- QUOTATIONS
DROP POLICY IF EXISTS "quotations_public_insert" ON public.quotations;
DROP POLICY IF EXISTS "quotations_admin_all" ON public.quotations;
CREATE POLICY "quotations_public_insert" ON public.quotations
  FOR INSERT WITH CHECK (status = 'pending_review');
CREATE POLICY "quotations_admin_all" ON public.quotations
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ==============================================================================
-- INDEXES
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_quotations_submitted_at ON public.quotations(submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotations_status ON public.quotations(status);
CREATE INDEX IF NOT EXISTS idx_comments_project_id ON public.comments(project_id);
CREATE INDEX IF NOT EXISTS idx_ratings_project_id ON public.ratings(project_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_project_id ON public.support_tickets(project_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referrer_project_id ON public.referrals(referrer_project_id);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- Enable Realtime WebSockets
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
  END IF;
END $$;
ALTER PUBLICATION supabase_realtime ADD TABLE public.projects;
ALTER PUBLICATION supabase_realtime ADD TABLE public.milestones;
ALTER PUBLICATION supabase_realtime ADD TABLE public.invoices;
ALTER PUBLICATION supabase_realtime ADD TABLE public.live_urls;
ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.support_tickets;
ALTER PUBLICATION supabase_realtime ADD TABLE public.referrals;
ALTER PUBLICATION supabase_realtime ADD TABLE public.quotations;

-- ==============================================================================
-- PRODUCTION SETUP & PURGE OF HISTORICAL DEMO SEED DATA
-- ==============================================================================
-- If your database previously had demo/seed projects, run this to ensure a clean production environment:
DELETE FROM public.live_urls WHERE project_id IN ('proj-bharatlogistics-01', 'proj-swasthyacare-01');
DELETE FROM public.invoices WHERE project_id IN ('proj-bharatlogistics-01', 'proj-swasthyacare-01');
DELETE FROM public.milestones WHERE project_id IN ('proj-bharatlogistics-01', 'proj-swasthyacare-01');
DELETE FROM public.comments WHERE project_id IN ('proj-bharatlogistics-01', 'proj-swasthyacare-01');
DELETE FROM public.ratings WHERE project_id IN ('proj-bharatlogistics-01', 'proj-swasthyacare-01');
DELETE FROM public.support_tickets WHERE project_id IN ('proj-bharatlogistics-01', 'proj-swasthyacare-01');
DELETE FROM public.projects WHERE id IN ('proj-bharatlogistics-01', 'proj-swasthyacare-01');
DELETE FROM public.profiles WHERE id IN ('client-bharatlogistics', 'client-swasthyacare');
