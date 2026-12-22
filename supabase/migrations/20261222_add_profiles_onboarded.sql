-- ==============================================================================
-- Ensure public.profiles has an explicit `onboarded` flag (Single Source of Truth)
-- Safe & idempotent: can be run multiple times in Supabase SQL Editor.
-- ==============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS onboarded BOOLEAN NOT NULL DEFAULT false;

-- Backfill existing admins and clients who already have a project row so they
-- are not forced back through /portal/onboarding.
UPDATE public.profiles p
SET onboarded = true
WHERE p.role = 'admin'
   OR EXISTS (
     SELECT 1 FROM public.projects pr WHERE pr.client_id = p.id
   );
