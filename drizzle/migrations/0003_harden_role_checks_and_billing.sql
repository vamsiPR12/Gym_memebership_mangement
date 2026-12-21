-- Role helpers answer only about the caller (or for trusted server/database sessions),
-- and a deactivated profile holds no role.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT (_user_id = auth.uid() OR coalesce(auth.role(), 'service_role') = 'service_role')
    AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = _user_id AND p.is_active)
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_u uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT (_u = auth.uid() OR coalesce(auth.role(), 'service_role') = 'service_role')
    AND (public.has_role(_u,'admin') OR public.has_role(_u,'trainer'))
$$;

CREATE OR REPLACE FUNCTION public.is_trainer_of(_trainer_user uuid, _member uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT (_trainer_user = auth.uid() OR coalesce(auth.role(), 'service_role') = 'service_role')
    AND EXISTS (SELECT 1 FROM public.trainer_assignments ta JOIN public.trainers t ON t.id = ta.trainer_id
      WHERE ta.member_id = _member AND t.profile_id = _trainer_user AND t.is_active)
$$;

-- A membership is active only when a confirmed payment exists for it.
CREATE OR REPLACE FUNCTION public.guard_membership_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status = 'active' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'active') THEN
    IF TG_OP = 'INSERT' OR NOT EXISTS (
      SELECT 1 FROM public.payments p WHERE p.membership_id = NEW.id AND p.status = 'confirmed'
    ) THEN
      RAISE EXCEPTION 'A membership becomes active only after a confirmed payment';
    END IF;
  END IF;
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION public.guard_membership_status() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER memberships_status_guard
  BEFORE INSERT OR UPDATE ON public.memberships
  FOR EACH ROW EXECUTE FUNCTION public.guard_membership_status();

-- Only admins record payments.
DROP POLICY "staff record payments" ON public.payments;
CREATE POLICY "admin record payments" ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (recorded_by = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'admin')));