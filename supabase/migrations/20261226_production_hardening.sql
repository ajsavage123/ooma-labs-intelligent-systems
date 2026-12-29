-- ==============================================================================
-- OOMA LABS INTELLIGENT SYSTEMS — PRODUCTION HARDENING MIGRATION
-- Date: 2026-12-26
--
-- Fixes:
--   1. Aligns CHECK constraints with real application values
--   2. Creates profiles automatically for every new auth user (even when email
--      confirmation is enabled and no session exists yet)
--   3. Consolidates RLS policies: removes legacy/permissive policies, clients
--      become read-only on admin-managed tables, with narrow INSERT-only and
--      RPC-based write paths for their own data
--   4. Enforces author/status/reward fields server-side via triggers
--   5. Adds SECURITY DEFINER RPCs:
--        - provision_client_workspace(...) : safe client onboarding + admin
--          project creation (profiles, project, milestones, invoices, URLs,
--          comments) in one atomic call
--        - append_ticket_update(...)       : clients can append a reply to
--          their own ticket without being able to change status/assignee
--   6. Tightens function execute privileges
-- ==============================================================================

-- ==============================================================================
-- 1. ALIGN CHECK CONSTRAINTS WITH APPLICATION DOMAIN
-- ==============================================================================

ALTER TABLE public.projects DROP CONSTRAINT IF EXISTS projects_status_check;
ALTER TABLE public.projects
  ADD CONSTRAINT projects_status_check CHECK (status IN (
    'in_development', 'sprint_planning', 'uat_testing', 'live_production', 'maintenance',
    'in_testing', 'live_deployed', 'paused', 'completed', 'archived'
  ));

ALTER TABLE public.live_urls DROP CONSTRAINT IF EXISTS live_urls_type_check;
ALTER TABLE public.live_urls
  ADD CONSTRAINT live_urls_type_check CHECK (type IN (
    'production', 'staging', 'figma', 'api_docs', 'mobile_preview', 'design', 'github'
  ));

ALTER TABLE public.live_urls DROP CONSTRAINT IF EXISTS live_urls_status_check;
ALTER TABLE public.live_urls
  ADD CONSTRAINT live_urls_status_check CHECK (status IN (
    'live', 'deploying', 'offline', 'internal', 'maintenance'
  ));

ALTER TABLE public.support_tickets DROP CONSTRAINT IF EXISTS support_tickets_category_check;
ALTER TABLE public.support_tickets
  ADD CONSTRAINT support_tickets_category_check CHECK (category IN (
    'bug', 'change_request', 'infra_scaling', 'billing', 'general',
    'feature', 'security', 'general_inquiry'
  ));

ALTER TABLE public.support_tickets DROP CONSTRAINT IF EXISTS support_tickets_priority_check;
ALTER TABLE public.support_tickets
  ADD CONSTRAINT support_tickets_priority_check CHECK (priority IN (
    'critical', 'high', 'medium', 'low', 'urgent'
  ));

ALTER TABLE public.invoices DROP CONSTRAINT IF EXISTS invoices_status_check;
ALTER TABLE public.invoices
  ADD CONSTRAINT invoices_status_check CHECK (status IN (
    'paid', 'pending', 'overdue', 'processing'
  ));

ALTER TABLE public.quotations DROP CONSTRAINT IF EXISTS quotations_status_check;
ALTER TABLE public.quotations
  ADD CONSTRAINT quotations_status_check CHECK (status IN (
    'pending_review', 'contacted', 'converted', 'archived'
  ));

-- ==============================================================================
-- 2. AUTO-CREATE PROFILE ROW FOR NEW AUTH USERS
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email, company, phone, role, onboarded)
  VALUES (
    NEW.id::text,
    COALESCE(
      NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''),
      NULLIF(NEW.raw_user_meta_data ->> 'name', ''),
      split_part(COALESCE(NEW.email, ''), '@', 1),
      'Client'
    ),
    COALESCE(NEW.email, NEW.id::text || '@unknown.local'),
    COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'company', ''), ''),
    NULLIF(NEW.raw_user_meta_data ->> 'phone', ''),
    'client',
    false
  )
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 3. CONSOLIDATE RLS POLICIES
--    Drop both legacy schema.sql names and earlier migration names, then
--    recreate one canonical set per table.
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

-- ---- profiles ----
DROP POLICY IF EXISTS "Allow public read access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow public write access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can read own profile or admin reads all" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile on signup" ON public.profiles;
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users insert own profile on signup" ON public.profiles;
DROP POLICY IF EXISTS "Admins full access to profiles" ON public.profiles;

CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid()::text = id OR public.is_admin());
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid()::text = id)
  WITH CHECK (auth.uid()::text = id AND role = public.get_my_profile_role());
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid()::text = id AND role = 'client');
CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---- projects ----
DROP POLICY IF EXISTS "Allow public read access to projects" ON public.projects;
DROP POLICY IF EXISTS "Allow public write access to projects" ON public.projects;
DROP POLICY IF EXISTS "Clients read own projects, admins read all" ON public.projects;
DROP POLICY IF EXISTS "Admins or owners insert projects" ON public.projects;
DROP POLICY IF EXISTS "Admins or owners update projects" ON public.projects;
DROP POLICY IF EXISTS "Admins delete projects" ON public.projects;
DROP POLICY IF EXISTS "Admins full access to projects" ON public.projects;
DROP POLICY IF EXISTS "Clients read own projects" ON public.projects;
DROP POLICY IF EXISTS "Clients update own projects" ON public.projects;

CREATE POLICY "projects_select_own_or_admin" ON public.projects
  FOR SELECT USING (client_id = auth.uid()::text OR public.is_admin());
CREATE POLICY "projects_admin_all" ON public.projects
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---- milestones ----
DROP POLICY IF EXISTS "Allow public read access to milestones" ON public.milestones;
DROP POLICY IF EXISTS "Allow public write access to milestones" ON public.milestones;
DROP POLICY IF EXISTS "Admins full access to milestones" ON public.milestones;
DROP POLICY IF EXISTS "Clients read own project milestones" ON public.milestones;
DROP POLICY IF EXISTS "View milestones for own project" ON public.milestones;
DROP POLICY IF EXISTS "Admins or project owner insert milestones" ON public.milestones;
DROP POLICY IF EXISTS "Admins update milestones" ON public.milestones;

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

-- ---- live_urls ----
DROP POLICY IF EXISTS "Allow public read access to live_urls" ON public.live_urls;
DROP POLICY IF EXISTS "Allow public write access to live_urls" ON public.live_urls;
DROP POLICY IF EXISTS "Admins full access to live_urls" ON public.live_urls;
DROP POLICY IF EXISTS "Clients read own project live_urls" ON public.live_urls;
DROP POLICY IF EXISTS "View live URLs for own project" ON public.live_urls;
DROP POLICY IF EXISTS "Admins manage live URLs" ON public.live_urls;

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

-- ---- invoices ----
DROP POLICY IF EXISTS "Allow public read access to invoices" ON public.invoices;
DROP POLICY IF EXISTS "Allow public write access to invoices" ON public.invoices;
DROP POLICY IF EXISTS "Admins full access to invoices" ON public.invoices;
DROP POLICY IF EXISTS "Clients read own project invoices" ON public.invoices;
DROP POLICY IF EXISTS "Clients update own project invoices (simulation pay)" ON public.invoices;
DROP POLICY IF EXISTS "Clients update own project invoices" ON public.invoices;
DROP POLICY IF EXISTS "View invoices for own project" ON public.invoices;
DROP POLICY IF EXISTS "Admins manage invoices" ON public.invoices;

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

-- ---- comments ----
DROP POLICY IF EXISTS "Allow public read access to comments" ON public.comments;
DROP POLICY IF EXISTS "Allow public write access to comments" ON public.comments;
DROP POLICY IF EXISTS "Admins full access to comments" ON public.comments;
DROP POLICY IF EXISTS "Project members access comments" ON public.comments;
DROP POLICY IF EXISTS "View comments for own project" ON public.comments;
DROP POLICY IF EXISTS "Add comments to own project" ON public.comments;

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

-- ---- ratings ----
DROP POLICY IF EXISTS "Allow public read access to ratings" ON public.ratings;
DROP POLICY IF EXISTS "Allow public write access to ratings" ON public.ratings;
DROP POLICY IF EXISTS "Admins full access to ratings" ON public.ratings;
DROP POLICY IF EXISTS "Clients submit project ratings" ON public.ratings;
DROP POLICY IF EXISTS "View ratings for own project" ON public.ratings;
DROP POLICY IF EXISTS "Submit rating for own project" ON public.ratings;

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

-- ---- support_tickets ----
DROP POLICY IF EXISTS "Allow public read access to support_tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "Allow public write access to support_tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "Admins full access to support_tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "Clients access own project tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "View support tickets for own project" ON public.support_tickets;
DROP POLICY IF EXISTS "Create support ticket for own project" ON public.support_tickets;
DROP POLICY IF EXISTS "Update support tickets" ON public.support_tickets;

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

-- ---- referrals ----
DROP POLICY IF EXISTS "Admins full access to referrals" ON public.referrals;
DROP POLICY IF EXISTS "Clients read own referrals" ON public.referrals;
DROP POLICY IF EXISTS "Clients insert own referrals" ON public.referrals;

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

-- ---- quotations ----
DROP POLICY IF EXISTS "Public can submit quotation leads" ON public.quotations;
DROP POLICY IF EXISTS "Admins read quotation leads" ON public.quotations;
DROP POLICY IF EXISTS "Admins update quotation leads" ON public.quotations;
DROP POLICY IF EXISTS "Admins delete quotation leads" ON public.quotations;

CREATE POLICY "quotations_public_insert" ON public.quotations
  FOR INSERT WITH CHECK (status = 'pending_review');
CREATE POLICY "quotations_admin_all" ON public.quotations
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ==============================================================================
-- 4. FIELD-LEVEL ENFORCEMENT TRIGGERS (SERVER-SIDE TRUTH FOR CLIENT WRITES)
-- ==============================================================================

-- comments: clients cannot impersonate other authors or pin/edit admin messages
CREATE OR REPLACE FUNCTION public.enforce_comment_client_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    SELECT COALESCE(NULLIF(name, ''), 'Client') INTO v_name
    FROM public.profiles WHERE id = auth.uid()::text;
    NEW.author_name := COALESCE(v_name, 'Client');
    NEW.author_role := 'client';
    NEW.author_avatar := NULL;
    NEW.is_pinned := false;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_comment_client_fields ON public.comments;
CREATE TRIGGER trg_enforce_comment_client_fields
  BEFORE INSERT ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_comment_client_fields();

-- ratings: client author is taken from profile, one rating per project
CREATE OR REPLACE FUNCTION public.enforce_rating_client_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    SELECT COALESCE(NULLIF(name, ''), 'Client') INTO v_name
    FROM public.profiles WHERE id = auth.uid()::text;
    NEW.author_name := COALESCE(v_name, 'Client');
    IF EXISTS (SELECT 1 FROM public.ratings WHERE project_id = NEW.project_id) THEN
      RAISE EXCEPTION 'A rating has already been submitted for this project'
        USING ERRCODE = '23505';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_rating_client_fields ON public.ratings;
CREATE TRIGGER trg_enforce_rating_client_fields
  BEFORE INSERT ON public.ratings
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_rating_client_fields();

-- support tickets: clients always open a fresh ticket with server defaults
CREATE OR REPLACE FUNCTION public.enforce_ticket_client_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    NEW.status := 'open';
    NEW.assigned_engineer := COALESCE(NULLIF(NEW.assigned_engineer, ''), 'OOMA Labs Team');
    NEW.updated_at := timezone('utc'::text, now());
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_ticket_client_insert ON public.support_tickets;
CREATE TRIGGER trg_enforce_ticket_client_insert
  BEFORE INSERT ON public.support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_ticket_client_insert();

-- referrals: clients cannot self-verify, self-price, or impersonate the referrer
CREATE OR REPLACE FUNCTION public.enforce_referral_client_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
  v_email text;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    SELECT COALESCE(NULLIF(name, ''), 'Client'), COALESCE(email, '')
      INTO v_name, v_email
      FROM public.profiles WHERE id = auth.uid()::text;
    NEW.referrer_name := COALESCE(v_name, 'Client');
    NEW.referrer_email := COALESCE(NULLIF(v_email, ''), '');
    NEW.status := 'under_vetting';
    NEW.advance_paid_inr := 0;
    NEW.reward_amount := 1000;
    NEW.updated_at := timezone('utc'::text, now());
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_referral_client_insert ON public.referrals;
CREATE TRIGGER trg_enforce_referral_client_insert
  BEFORE INSERT ON public.referrals
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_referral_client_insert();

-- quotations: public submissions are always pending_review with bounded sizes
CREATE OR REPLACE FUNCTION public.enforce_quotation_public_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    IF NEW.email IS NULL OR length(trim(NEW.email)) = 0 THEN
      RAISE EXCEPTION 'Email is required';
    END IF;
    NEW.status := 'pending_review';
    NEW.submitted_at := timezone('utc'::text, now());
    NEW.updated_at := timezone('utc'::text, now());
    NEW.contact_name := left(trim(COALESCE(NEW.contact_name, '')), 160);
    NEW.company_name := left(trim(COALESCE(NEW.company_name, '')), 160);
    NEW.email := left(lower(trim(NEW.email)), 254);
    NEW.phone := left(trim(COALESCE(NEW.phone, '')), 40);
    NEW.project_category := left(trim(COALESCE(NEW.project_category, '')), 120);
    NEW.requirement_scope := left(trim(COALESCE(NEW.requirement_scope, '')), 5000);
    NEW.budget_range := left(trim(COALESCE(NEW.budget_range, '')), 120);
    NEW.timeline := left(trim(COALESCE(NEW.timeline, '')), 120);
    NEW.referral_code := left(trim(COALESCE(NEW.referral_code, '')), 80);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_quotation_public_insert ON public.quotations;
CREATE TRIGGER trg_enforce_quotation_public_insert
  BEFORE INSERT ON public.quotations
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_quotation_public_insert();

-- ==============================================================================
-- 5. SECURITY DEFINER RPCS
-- ==============================================================================

-- Atomic onboarding / project provisioning. Clients may only provision their
-- own workspace; admins may provision for any client. Invoices created by
-- non-admins are always forced to 'pending'.
CREATE OR REPLACE FUNCTION public.provision_client_workspace(
  p_client jsonb,
  p_project jsonb,
  p_milestones jsonb DEFAULT '[]'::jsonb,
  p_invoices jsonb DEFAULT '[]'::jsonb,
  p_live_urls jsonb DEFAULT '[]'::jsonb,
  p_comments jsonb DEFAULT '[]'::jsonb
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid text := auth.uid()::text;
  v_is_admin boolean := false;
  v_client_id text := p_client ->> 'id';
  v_project_id text := p_project ->> 'id';
  v_role text;
  v_author_name text;
  v_item jsonb;
  v_status text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000';
  END IF;
  IF COALESCE(v_client_id, '') = '' OR COALESCE(v_project_id, '') = '' THEN
    RAISE EXCEPTION 'Client id and project id are required';
  END IF;

  v_is_admin := public.is_admin();

  IF NOT v_is_admin AND (v_client_id <> v_uid OR (p_project ->> 'client_id') <> v_uid) THEN
    RAISE EXCEPTION 'You may only provision your own workspace' USING ERRCODE = '42501';
  END IF;

  v_role := CASE
    WHEN v_is_admin AND (p_client ->> 'role') IN ('admin', 'engineer') THEN p_client ->> 'role'
    ELSE 'client'
  END;

  INSERT INTO public.profiles (id, name, email, company, title, phone, avatar_url, role, onboarded)
  VALUES (
    v_client_id,
    COALESCE(NULLIF(trim(p_client ->> 'name'), ''), 'Client'),
    COALESCE(NULLIF(lower(trim(p_client ->> 'email')), ''), v_client_id || '@unknown.local'),
    COALESCE(p_client ->> 'company', ''),
    NULLIF(p_client ->> 'title', ''),
    NULLIF(p_client ->> 'phone', ''),
    NULLIF(p_client ->> 'avatar', ''),
    v_role,
    COALESCE((p_client ->> 'onboarded')::boolean, false)
  )
  ON CONFLICT (id) DO UPDATE SET
    name = COALESCE(NULLIF(EXCLUDED.name, ''), public.profiles.name),
    company = COALESCE(NULLIF(EXCLUDED.company, ''), public.profiles.company),
    title = COALESCE(EXCLUDED.title, public.profiles.title),
    phone = COALESCE(EXCLUDED.phone, public.profiles.phone),
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
    onboarded = EXCLUDED.onboarded;

  INSERT INTO public.projects (
    id, client_id, title, company, summary, tier, overall_progress, status,
    start_date, target_launch_date, tech_stack, lead_name, lead_role, lead_email, lead_avatar
  )
  VALUES (
    v_project_id,
    v_client_id,
    COALESCE(NULLIF(trim(p_project ->> 'title'), ''), 'New Project'),
    COALESCE(NULLIF(trim(p_project ->> 'company'), ''), p_client ->> 'company', ''),
    p_project ->> 'summary',
    COALESCE(NULLIF(p_project ->> 'tier', ''), 'Strategic Engineering'),
    LEAST(GREATEST(COALESCE((p_project ->> 'overall_progress')::int, 0), 0), 100),
    COALESCE(NULLIF(p_project ->> 'status', ''), 'in_development'),
    COALESCE(NULLIF(p_project ->> 'start_date', ''), ''),
    COALESCE(NULLIF(p_project ->> 'target_launch_date', ''), ''),
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p_project -> 'tech_stack', '[]'::jsonb))),
    COALESCE(NULLIF(p_project ->> 'lead_name', ''), 'OOMA Labs Team'),
    COALESCE(NULLIF(p_project ->> 'lead_role', ''), 'Lead Systems Architect (OOMA Labs Hyderabad)'),
    COALESCE(NULLIF(p_project ->> 'lead_email', ''), 'hello@oomalabs.com'),
    p_project ->> 'lead_avatar'
  )
  ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    company = EXCLUDED.company,
    summary = EXCLUDED.summary,
    tier = EXCLUDED.tier,
    overall_progress = EXCLUDED.overall_progress,
    status = EXCLUDED.status,
    start_date = EXCLUDED.start_date,
    target_launch_date = EXCLUDED.target_launch_date,
    tech_stack = EXCLUDED.tech_stack,
    lead_name = EXCLUDED.lead_name,
    lead_role = EXCLUDED.lead_role,
    lead_email = EXCLUDED.lead_email,
    lead_avatar = EXCLUDED.lead_avatar,
    updated_at = timezone('utc'::text, now());

  -- Milestones
  FOR v_item IN SELECT value FROM jsonb_array_elements(COALESCE(p_milestones, '[]'::jsonb))
  LOOP
    CONTINUE WHEN COALESCE(v_item ->> 'id', '') = '';
    INSERT INTO public.milestones (
      id, project_id, title, description, status, progress, due_date,
      completed_date, deliverables, sort_order
    )
    VALUES (
      v_item ->> 'id',
      v_project_id,
      COALESCE(NULLIF(v_item ->> 'title', ''), 'Milestone'),
      v_item ->> 'description',
      COALESCE(NULLIF(v_item ->> 'status', ''), 'pending'),
      LEAST(GREATEST(COALESCE((v_item ->> 'progress')::int, 0), 0), 100),
      COALESCE(NULLIF(v_item ->> 'due_date', ''), ''),
      NULLIF(v_item ->> 'completed_date', ''),
      ARRAY(SELECT jsonb_array_elements_text(COALESCE(v_item -> 'deliverables', '[]'::jsonb))),
      GREATEST(COALESCE((v_item ->> 'sort_order')::int, 1), 1)
    )
    ON CONFLICT (id) DO UPDATE SET
      title = EXCLUDED.title,
      description = EXCLUDED.description,
      status = EXCLUDED.status,
      progress = EXCLUDED.progress,
      due_date = EXCLUDED.due_date,
      completed_date = EXCLUDED.completed_date,
      deliverables = EXCLUDED.deliverables,
      sort_order = EXCLUDED.sort_order;
  END LOOP;

  -- Invoices (non-admin-created invoices are always pending and unverified)
  FOR v_item IN SELECT value FROM jsonb_array_elements(COALESCE(p_invoices, '[]'::jsonb))
  LOOP
    CONTINUE WHEN COALESCE(v_item ->> 'id', '') = '';
    v_status := CASE
      WHEN NOT v_is_admin THEN 'pending'
      WHEN (v_item ->> 'status') IN ('paid', 'pending', 'overdue', 'processing') THEN v_item ->> 'status'
      ELSE 'pending'
    END;
    INSERT INTO public.invoices (
      id, project_id, invoice_number, milestone_title, amount, currency,
      gst_sac, issue_date, due_date, paid_date, status, payment_method, razorpay_payment_id
    )
    VALUES (
      v_item ->> 'id',
      v_project_id,
      COALESCE(NULLIF(v_item ->> 'invoice_number', ''), v_item ->> 'id'),
      COALESCE(NULLIF(v_item ->> 'milestone_title', ''), 'Milestone'),
      GREATEST(COALESCE((v_item ->> 'amount')::numeric, 0), 0),
      COALESCE(NULLIF(v_item ->> 'currency', ''), 'INR'),
      COALESCE(NULLIF(v_item ->> 'gst_sac', ''), '998314'),
      COALESCE(NULLIF(v_item ->> 'issue_date', ''), ''),
      COALESCE(NULLIF(v_item ->> 'due_date', ''), ''),
      CASE WHEN v_status = 'paid' THEN NULLIF(v_item ->> 'paid_date', '') ELSE NULL END,
      v_status,
      NULLIF(v_item ->> 'payment_method', ''),
      NULLIF(v_item ->> 'razorpay_payment_id', '')
    )
    ON CONFLICT (id) DO NOTHING;
  END LOOP;

  -- Live URLs
  FOR v_item IN SELECT value FROM jsonb_array_elements(COALESCE(p_live_urls, '[]'::jsonb))
  LOOP
    CONTINUE WHEN COALESCE(v_item ->> 'id', '') = '';
    INSERT INTO public.live_urls (
      id, project_id, label, url, type, status, uptime, last_deployed, notes
    )
    VALUES (
      v_item ->> 'id',
      v_project_id,
      COALESCE(NULLIF(v_item ->> 'label', ''), 'Environment'),
      COALESCE(NULLIF(v_item ->> 'url', ''), ''),
      COALESCE(NULLIF(v_item ->> 'type', ''), 'production'),
      COALESCE(NULLIF(v_item ->> 'status', ''), 'live'),
      v_item ->> 'uptime',
      v_item ->> 'last_deployed',
      v_item ->> 'notes'
    )
    ON CONFLICT (id) DO UPDATE SET
      label = EXCLUDED.label,
      url = EXCLUDED.url,
      type = EXCLUDED.type,
      status = EXCLUDED.status,
      uptime = EXCLUDED.uptime,
      last_deployed = EXCLUDED.last_deployed,
      notes = EXCLUDED.notes;
  END LOOP;

  -- Comments
  IF NOT v_is_admin THEN
    SELECT COALESCE(NULLIF(name, ''), 'Client') INTO v_author_name
    FROM public.profiles WHERE id = v_uid;
  END IF;
  FOR v_item IN SELECT value FROM jsonb_array_elements(COALESCE(p_comments, '[]'::jsonb))
  LOOP
    CONTINUE WHEN COALESCE(v_item ->> 'id', '') = '';
    INSERT INTO public.comments (
      id, project_id, author_name, author_role, author_avatar, message, is_pinned, attachments
    )
    VALUES (
      v_item ->> 'id',
      v_project_id,
      CASE WHEN v_is_admin THEN COALESCE(NULLIF(v_item ->> 'author_name', ''), 'OOMA Labs Team') ELSE COALESCE(v_author_name, 'Client') END,
      CASE WHEN v_is_admin THEN COALESCE(NULLIF(v_item ->> 'author_role', ''), 'engineer') ELSE 'client' END,
      CASE WHEN v_is_admin THEN NULLIF(v_item ->> 'author_avatar', '') ELSE NULL END,
      COALESCE(v_item ->> 'message', ''),
      CASE WHEN v_is_admin THEN COALESCE((v_item ->> 'is_pinned')::boolean, false) ELSE false END,
      COALESCE(v_item -> 'attachments', '[]'::jsonb)
    )
    ON CONFLICT (id) DO NOTHING;
  END LOOP;

  RETURN true;
END;
$$;

-- Append a client/admin reply to a support ticket without granting general
-- UPDATE access to status, assignee, or prior updates.
CREATE OR REPLACE FUNCTION public.append_ticket_update(
  p_ticket_id text,
  p_message text,
  p_attachments jsonb DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid text := auth.uid()::text;
  v_ticket public.support_tickets%ROWTYPE;
  v_name text;
  v_is_admin boolean;
  v_update jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000';
  END IF;
  IF p_message IS NULL OR length(trim(p_message)) = 0 THEN
    RAISE EXCEPTION 'Message is required';
  END IF;

  v_is_admin := public.is_admin();

  SELECT t.* INTO v_ticket
  FROM public.support_tickets t
  JOIN public.projects p ON p.id = t.project_id
  WHERE t.id = p_ticket_id
    AND (p.client_id = v_uid OR v_is_admin);

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ticket not found or access denied' USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(NULLIF(name, ''), 'Client') INTO v_name
  FROM public.profiles WHERE id = v_uid;

  v_update := jsonb_build_object(
    'id', 'up-' || floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint::text,
    'sender', COALESCE(v_name, CASE WHEN v_is_admin THEN 'OOMA Labs Team' ELSE 'Client' END),
    'senderRole', CASE WHEN v_is_admin THEN 'admin' ELSE 'client' END,
    'message', trim(p_message),
    'time', 'Just now'
  );
  IF p_attachments IS NOT NULL AND jsonb_typeof(p_attachments) = 'array' THEN
    v_update := v_update || jsonb_build_object('attachments', p_attachments);
  END IF;

  UPDATE public.support_tickets
  SET updates = COALESCE(updates, '[]'::jsonb) || jsonb_build_array(v_update),
      updated_at = timezone('utc'::text, now())
  WHERE id = p_ticket_id;

  RETURN v_update;
END;
$$;

-- ==============================================================================
-- 6. FUNCTION PRIVILEGES
-- ==============================================================================

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.get_my_profile_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_profile_role() TO authenticated;

REVOKE ALL ON FUNCTION public.provision_client_workspace(jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.provision_client_workspace(jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) TO authenticated;

REVOKE ALL ON FUNCTION public.append_ticket_update(text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.append_ticket_update(text, text, jsonb) TO authenticated;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_comment_client_fields() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_rating_client_fields() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_ticket_client_insert() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_referral_client_insert() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_quotation_public_insert() FROM PUBLIC;

-- ==============================================================================
-- 7. SUPPORTING INDEXES
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_quotations_submitted_at ON public.quotations(submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotations_status ON public.quotations(status);
CREATE INDEX IF NOT EXISTS idx_comments_project_id ON public.comments(project_id);
CREATE INDEX IF NOT EXISTS idx_ratings_project_id ON public.ratings(project_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_project_id ON public.support_tickets(project_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referrer_project_id ON public.referrals(referrer_project_id);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
