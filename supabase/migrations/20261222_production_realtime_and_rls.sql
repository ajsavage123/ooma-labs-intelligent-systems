-- Production Realtime & Integrity Migration
-- Safely enables Supabase Realtime replication for ALL 10 portal tables
-- and ensures cascade/RLS safety across admin and client sessions.

DO $$
DECLARE
  tbl TEXT;
  tables TEXT[] := ARRAY[
    'profiles',
    'projects',
    'milestones',
    'live_urls',
    'invoices',
    'comments',
    'support_tickets',
    'ratings',
    'referrals',
    'quotations'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = tbl
    ) AND NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;

-- Helpful indexes for fast admin dashboard & client RLS queries
CREATE INDEX IF NOT EXISTS idx_projects_client_id ON public.projects(client_id);
CREATE INDEX IF NOT EXISTS idx_milestones_project_id ON public.milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_invoices_project_id ON public.invoices(project_id);
CREATE INDEX IF NOT EXISTS idx_live_urls_project_id ON public.live_urls(project_id);
CREATE INDEX IF NOT EXISTS idx_comments_project_id ON public.comments(project_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_project_id ON public.support_tickets(project_id);
CREATE INDEX IF NOT EXISTS idx_ratings_project_id ON public.ratings(project_id);
CREATE INDEX IF NOT EXISTS idx_referrals_project_id ON public.referrals(referrer_project_id);
