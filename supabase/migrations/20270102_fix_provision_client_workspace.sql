-- Fix: provision_client_workspace RPC error
-- "INSERT has more expressions than target columns"
-- Also persists p_project->>'referral_code' atomically into public.projects.
-- Safe to run multiple times (idempotent).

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

  -- 1. Profiles (9 columns, 9 values)
  INSERT INTO public.profiles (
    id, name, email, company, title, phone, avatar_url, role, onboarded
  )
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

  -- 2. Projects (16 columns, 16 values — includes referral_code)
  INSERT INTO public.projects (
    id, client_id, title, company, summary, tier, overall_progress, status,
    start_date, target_launch_date, tech_stack, referral_code,
    lead_name, lead_role, lead_email, lead_avatar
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
    NULLIF(upper(trim(COALESCE(p_project ->> 'referral_code', ''))), ''),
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
    referral_code = COALESCE(public.projects.referral_code, EXCLUDED.referral_code),
    lead_name = EXCLUDED.lead_name,
    lead_role = EXCLUDED.lead_role,
    lead_email = EXCLUDED.lead_email,
    lead_avatar = EXCLUDED.lead_avatar,
    updated_at = timezone('utc'::text, now());

  -- 3. Milestones (10 columns, 10 values)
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

  -- 4. Invoices (13 columns, 13 values — non-admin invoices are always pending)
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

  -- 5. Live URLs (9 columns, 9 values)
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

  -- 6. Comments (8 columns, 8 values)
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

REVOKE ALL ON FUNCTION public.provision_client_workspace(jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.provision_client_workspace(jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) TO authenticated;
