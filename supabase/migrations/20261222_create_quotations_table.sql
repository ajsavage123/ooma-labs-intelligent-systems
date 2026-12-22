-- Quotation leads table for cross-device Admin Console sync
-- Public visitors may submit new leads (INSERT only).
-- Only authenticated admins may read, update, or delete quotation leads.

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

ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can submit quotation leads" ON public.quotations;
DROP POLICY IF EXISTS "Admins read quotation leads" ON public.quotations;
DROP POLICY IF EXISTS "Admins update quotation leads" ON public.quotations;
DROP POLICY IF EXISTS "Admins delete quotation leads" ON public.quotations;

CREATE POLICY "Public can submit quotation leads" ON public.quotations
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins read quotation leads" ON public.quotations
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins update quotation leads" ON public.quotations
  FOR UPDATE USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete quotation leads" ON public.quotations
  FOR DELETE USING (public.is_admin());

-- Enable Realtime push notifications for /oomaadmin
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'quotations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.quotations;
  END IF;
END $$;
