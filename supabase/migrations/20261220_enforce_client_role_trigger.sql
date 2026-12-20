-- Defense-in-depth: prevent any newly registered auth.users record from creating
-- a public.profiles row with elevated role (e.g., 'admin').
-- Also keep public.invoices strictly read-only for clients (admins / service_role only).

CREATE OR REPLACE FUNCTION public.enforce_default_client_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    NEW.role := 'client';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_default_client_role ON public.profiles;
CREATE TRIGGER trg_enforce_default_client_role
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_default_client_role();

-- Ensure RLS policies on public.profiles INSERT strictly enforce role = 'client'
DROP POLICY IF EXISTS "Users can insert own profile on signup" ON public.profiles;
CREATE POLICY "Users can insert own profile on signup" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid()::text = id AND role = 'client');

-- Ensure public.invoices remains strictly admin/service_role for INSERT/UPDATE/DELETE
DROP POLICY IF EXISTS "Clients update own project invoices (simulation pay)" ON public.invoices;
DROP POLICY IF EXISTS "Clients update own project invoices" ON public.invoices;
DROP POLICY IF EXISTS "View invoices for own project" ON public.invoices;
DROP POLICY IF EXISTS "Admins manage invoices" ON public.invoices;

CREATE POLICY "View invoices for own project" ON public.invoices
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = invoices.project_id
        AND (p.client_id = auth.uid()::text OR public.is_admin())
    )
  );

CREATE POLICY "Admins manage invoices" ON public.invoices
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());
