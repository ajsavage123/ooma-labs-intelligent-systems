-- Automatically remove public.projects (and child records) + public.profiles
-- when a user is deleted from Supabase Authentication (auth.users).
-- Prevents orphaned projects in Admin and prevents profiles_email_key 409 errors
-- when deleted test emails re-register.
-- Safe to run multiple times (idempotent).

CREATE OR REPLACE FUNCTION public.handle_auth_user_deleted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Delete child records for any projects owned by the deleted user
  DELETE FROM public.milestones
    WHERE project_id IN (SELECT id FROM public.projects WHERE client_id = OLD.id::text);
  DELETE FROM public.invoices
    WHERE project_id IN (SELECT id FROM public.projects WHERE client_id = OLD.id::text);
  DELETE FROM public.live_urls
    WHERE project_id IN (SELECT id FROM public.projects WHERE client_id = OLD.id::text);
  DELETE FROM public.comments
    WHERE project_id IN (SELECT id FROM public.projects WHERE client_id = OLD.id::text);
  DELETE FROM public.ratings
    WHERE project_id IN (SELECT id FROM public.projects WHERE client_id = OLD.id::text);
  DELETE FROM public.support_tickets
    WHERE project_id IN (SELECT id FROM public.projects WHERE client_id = OLD.id::text);
  DELETE FROM public.referrals
    WHERE referrer_project_id IN (SELECT id FROM public.projects WHERE client_id = OLD.id::text);

  -- Delete the user's projects and profile
  DELETE FROM public.projects WHERE client_id = OLD.id::text;
  DELETE FROM public.profiles WHERE id = OLD.id::text;

  RETURN OLD;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_auth_user_deleted() FROM PUBLIC;

DROP TRIGGER IF EXISTS on_auth_user_deleted ON auth.users;
CREATE TRIGGER on_auth_user_deleted
  AFTER DELETE ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_auth_user_deleted();
