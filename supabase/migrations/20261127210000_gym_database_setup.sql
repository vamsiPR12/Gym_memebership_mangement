-- Gym Membership Management - fresh Supabase project bootstrap
-- Project: gym-membership-prod (tieazyshahnpzsoppdio)
-- Region: South Asia 1 (Mumbai)
--
-- IMPORTANT:
-- 1. Run ONLY in the brand-new, empty Supabase project.
-- 2. This script creates the application schema and policies; it is not an
--    incremental migration and is not safe to rerun.
-- 3. Review the SQL and keep the original Lovable project untouched until
--    the new project is tested.
-- 4. After this SQL succeeds, update the first-admin server function as noted
--    at the bottom before opening /setup publicly.
--
CREATE TYPE public.app_role AS ENUM ('admin','trainer','member');
CREATE TYPE public.membership_status AS ENUM ('active','expired','pending','cancelled');
CREATE TYPE public.payment_method AS ENUM ('cash','upi','card','bank_transfer');
CREATE TYPE public.payment_status AS ENUM ('confirmed','voided');
CREATE TYPE public.announcement_status AS ENUM ('draft','published','archived');

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

CREATE SEQUENCE public.member_code_seq START 1001;

-- profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  member_code text NOT NULL UNIQUE DEFAULT ('IF' || nextval('public.member_code_seq')),
  full_name text NOT NULL DEFAULT '',
  email text,
  phone text,
  date_of_birth date,
  gender text,
  address text,
  emergency_contact text,
  avatar_url text,
  joined_on date NOT NULL DEFAULT current_date,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- roles
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- trainers
CREATE TABLE public.trainers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  specialization text,
  bio text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trainers TO authenticated;
GRANT ALL ON public.trainers TO service_role;
ALTER TABLE public.trainers ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trainers_updated BEFORE UPDATE ON public.trainers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.trainer_assignments (
  member_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  trainer_id uuid NOT NULL REFERENCES public.trainers(id) ON DELETE CASCADE,
  assigned_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.trainer_assignments(trainer_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trainer_assignments TO authenticated;
GRANT ALL ON public.trainer_assignments TO service_role;
ALTER TABLE public.trainer_assignments ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_trainer_of(_trainer_user uuid, _member uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.trainer_assignments ta JOIN public.trainers t ON t.id = ta.trainer_id
    WHERE ta.member_id = _member AND t.profile_id = _trainer_user AND t.is_active)
$$;
CREATE OR REPLACE FUNCTION public.is_staff(_u uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_u,'admin') OR public.has_role(_u,'trainer')
$$;

-- plans
CREATE TABLE public.membership_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  duration_days int NOT NULL CHECK (duration_days > 0),
  price_paise int NOT NULL CHECK (price_paise >= 0),
  features text[] NOT NULL DEFAULT '{}',
  is_popular boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.membership_plans TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.membership_plans TO authenticated;
GRANT ALL ON public.membership_plans TO service_role;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER plans_updated BEFORE UPDATE ON public.membership_plans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- memberships
CREATE TABLE public.memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.membership_plans(id) ON DELETE RESTRICT,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status public.membership_status NOT NULL DEFAULT 'pending',
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);
CREATE INDEX ON public.memberships(member_id);
CREATE INDEX ON public.memberships(end_date);
CREATE INDEX ON public.memberships(status);
GRANT SELECT, INSERT, UPDATE ON public.memberships TO authenticated;
GRANT ALL ON public.memberships TO service_role;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER memberships_updated BEFORE UPDATE ON public.memberships FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- payments (insert-only; corrections void + new row)
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  membership_id uuid REFERENCES public.memberships(id) ON DELETE SET NULL,
  plan_id uuid REFERENCES public.membership_plans(id) ON DELETE SET NULL,
  amount_paise int NOT NULL CHECK (amount_paise > 0),
  paid_on date NOT NULL DEFAULT current_date,
  method public.payment_method NOT NULL,
  reference text NOT NULL UNIQUE,
  notes text,
  status public.payment_status NOT NULL DEFAULT 'confirmed',
  corrects_payment_id uuid REFERENCES public.payments(id),
  recorded_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.payments(member_id);
CREATE INDEX ON public.payments(paid_on);
GRANT SELECT, INSERT, UPDATE ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- workouts
CREATE TABLE public.workout_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  is_template boolean NOT NULL DEFAULT false,
  member_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  template_id uuid REFERENCES public.workout_plans(id) ON DELETE SET NULL,
  trainer_id uuid REFERENCES public.trainers(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (is_template OR member_id IS NOT NULL)
);
CREATE INDEX ON public.workout_plans(member_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_plans TO authenticated;
GRANT ALL ON public.workout_plans TO service_role;
ALTER TABLE public.workout_plans ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER wp_updated BEFORE UPDATE ON public.workout_plans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.workout_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.workout_plans(id) ON DELETE CASCADE,
  day_label text NOT NULL,
  sort_order int NOT NULL DEFAULT 0
);
CREATE INDEX ON public.workout_days(plan_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_days TO authenticated;
GRANT ALL ON public.workout_days TO service_role;
ALTER TABLE public.workout_days ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day_id uuid NOT NULL REFERENCES public.workout_days(id) ON DELETE CASCADE,
  name text NOT NULL,
  sets int NOT NULL DEFAULT 3 CHECK (sets > 0),
  reps text NOT NULL DEFAULT '10',
  rest_seconds int NOT NULL DEFAULT 60 CHECK (rest_seconds >= 0),
  instructions text,
  image_url text,
  sort_order int NOT NULL DEFAULT 0
);
CREATE INDEX ON public.exercises(day_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exercises TO authenticated;
GRANT ALL ON public.exercises TO service_role;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.workout_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  completed_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (member_id, exercise_id, completed_on)
);
CREATE INDEX ON public.workout_completions(member_id, completed_on);
GRANT SELECT, INSERT, DELETE ON public.workout_completions TO authenticated;
GRANT ALL ON public.workout_completions TO service_role;
ALTER TABLE public.workout_completions ENABLE ROW LEVEL SECURITY;

-- announcements
CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  status public.announcement_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements TO authenticated;
GRANT ALL ON public.announcements TO service_role;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER ann_updated BEFORE UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.announcement_reads (
  announcement_id uuid NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (announcement_id, member_id)
);
GRANT SELECT, INSERT ON public.announcement_reads TO authenticated;
GRANT ALL ON public.announcement_reads TO service_role;
ALTER TABLE public.announcement_reads ENABLE ROW LEVEL SECURITY;

-- audit log
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id uuid,
  before jsonb,
  after jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.audit_logs(entity, entity_id);
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- settings (single row)
CREATE TABLE public.gym_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  name text NOT NULL, address text, phone text, email text, map_url text,
  hours jsonb NOT NULL DEFAULT '[]', socials jsonb NOT NULL DEFAULT '{}',
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.gym_settings TO anon;
GRANT SELECT, UPDATE ON public.gym_settings TO authenticated;
GRANT ALL ON public.gym_settings TO service_role;
ALTER TABLE public.gym_settings ENABLE ROW LEVEL SECURITY;

-- ===== Policies =====
CREATE POLICY "own or staff read profile" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.has_role(auth.uid(),'admin') OR public.is_trainer_of(auth.uid(), id) OR public.has_role(auth.uid(),'trainer') AND EXISTS (SELECT 1 FROM public.trainers t WHERE t.profile_id = profiles.id));
CREATE POLICY "admin writes profiles" ON public.profiles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
-- members update own limited fields via server function only (column guard trigger below)
CREATE POLICY "member updates own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE OR REPLACE FUNCTION public.guard_profile_update() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(),'admin') THEN
    IF NEW.member_code IS DISTINCT FROM OLD.member_code OR NEW.is_active IS DISTINCT FROM OLD.is_active
       OR NEW.joined_on IS DISTINCT FROM OLD.joined_on OR NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Not allowed to change these fields';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER profiles_guard BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_profile_update();

CREATE POLICY "read own roles" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "auth read trainers" ON public.trainers FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin manage trainers" ON public.trainers FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "read assignments" ON public.trainer_assignments FOR SELECT TO authenticated
  USING (member_id = auth.uid() OR public.has_role(auth.uid(),'admin') OR public.is_trainer_of(auth.uid(), member_id));
CREATE POLICY "admin manage assignments" ON public.trainer_assignments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "public read active plans" ON public.membership_plans FOR SELECT TO anon, authenticated
  USING (is_active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin manage plans" ON public.membership_plans FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "read memberships" ON public.memberships FOR SELECT TO authenticated
  USING (member_id = auth.uid() OR public.has_role(auth.uid(),'admin') OR public.is_trainer_of(auth.uid(), member_id));
CREATE POLICY "admin write memberships" ON public.memberships FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update memberships" ON public.memberships FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "read payments" ON public.payments FOR SELECT TO authenticated
  USING (member_id = auth.uid() OR public.has_role(auth.uid(),'admin') OR public.is_trainer_of(auth.uid(), member_id));
CREATE POLICY "staff record payments" ON public.payments FOR INSERT TO authenticated
  WITH CHECK (recorded_by = auth.uid() AND (public.has_role(auth.uid(),'admin') OR public.is_trainer_of(auth.uid(), member_id)));
CREATE POLICY "admin void payments" ON public.payments FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.guard_payment_update() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.amount_paise IS DISTINCT FROM OLD.amount_paise OR NEW.member_id IS DISTINCT FROM OLD.member_id
     OR NEW.paid_on IS DISTINCT FROM OLD.paid_on OR NEW.method IS DISTINCT FROM OLD.method OR NEW.reference IS DISTINCT FROM OLD.reference THEN
    RAISE EXCEPTION 'Payments cannot be edited; void and record a correction instead';
  END IF;
  INSERT INTO public.audit_logs(actor_id, action, entity, entity_id, before, after)
    VALUES (auth.uid(), 'payment.update', 'payment', OLD.id, to_jsonb(OLD), to_jsonb(NEW));
  RETURN NEW;
END $$;
CREATE TRIGGER payments_guard BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.guard_payment_update();

CREATE OR REPLACE FUNCTION public.can_access_plan(_plan uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.workout_plans p WHERE p.id = _plan AND (
    public.has_role(auth.uid(),'admin')
    OR (p.is_template AND public.has_role(auth.uid(),'trainer'))
    OR p.member_id = auth.uid()
    OR (p.member_id IS NOT NULL AND public.is_trainer_of(auth.uid(), p.member_id))))
$$;
CREATE OR REPLACE FUNCTION public.can_edit_plan(_plan uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.workout_plans p WHERE p.id = _plan AND (
    public.has_role(auth.uid(),'admin')
    OR (p.is_template AND public.has_role(auth.uid(),'trainer'))
    OR (p.member_id IS NOT NULL AND public.is_trainer_of(auth.uid(), p.member_id))))
$$;

CREATE POLICY "read plans" ON public.workout_plans FOR SELECT TO authenticated USING (public.can_access_plan(id));
CREATE POLICY "insert plans" ON public.workout_plans FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'admin') OR (public.has_role(auth.uid(),'trainer') AND (is_template OR public.is_trainer_of(auth.uid(), member_id))));
CREATE POLICY "update plans" ON public.workout_plans FOR UPDATE TO authenticated USING (public.can_edit_plan(id)) WITH CHECK (public.can_edit_plan(id));
CREATE POLICY "delete plans" ON public.workout_plans FOR DELETE TO authenticated USING (public.can_edit_plan(id));

CREATE POLICY "read days" ON public.workout_days FOR SELECT TO authenticated USING (public.can_access_plan(plan_id));
CREATE POLICY "write days" ON public.workout_days FOR ALL TO authenticated USING (public.can_edit_plan(plan_id)) WITH CHECK (public.can_edit_plan(plan_id));

CREATE POLICY "read exercises" ON public.exercises FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.workout_days d WHERE d.id = day_id AND public.can_access_plan(d.plan_id)));
CREATE POLICY "write exercises" ON public.exercises FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.workout_days d WHERE d.id = day_id AND public.can_edit_plan(d.plan_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.workout_days d WHERE d.id = day_id AND public.can_edit_plan(d.plan_id)));

CREATE POLICY "read completions" ON public.workout_completions FOR SELECT TO authenticated
  USING (member_id = auth.uid() OR public.has_role(auth.uid(),'admin') OR public.is_trainer_of(auth.uid(), member_id));
CREATE POLICY "member logs completion" ON public.workout_completions FOR INSERT TO authenticated
  WITH CHECK (member_id = auth.uid() AND EXISTS (SELECT 1 FROM public.exercises e JOIN public.workout_days d ON d.id = e.day_id JOIN public.workout_plans p ON p.id = d.plan_id WHERE e.id = exercise_id AND p.member_id = auth.uid()));
CREATE POLICY "member undoes completion" ON public.workout_completions FOR DELETE TO authenticated USING (member_id = auth.uid());

CREATE POLICY "read announcements" ON public.announcements FOR SELECT TO authenticated
  USING (status = 'published' OR public.is_staff(auth.uid()));
CREATE POLICY "admin manage announcements" ON public.announcements FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "read own reads" ON public.announcement_reads FOR SELECT TO authenticated
  USING (member_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "mark own read" ON public.announcement_reads FOR INSERT TO authenticated WITH CHECK (member_id = auth.uid());

CREATE POLICY "admin read audit" ON public.audit_logs FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE POLICY "public read settings" ON public.gym_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin update settings" ON public.gym_settings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- auto profile on new auth user (role assigned by admin server function)
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- membership status automation: derived from dates, persisted daily
CREATE OR REPLACE FUNCTION public.refresh_membership_statuses(_today date DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date) RETURNS int
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  UPDATE public.memberships SET status = 'expired' WHERE status = 'active' AND end_date < _today;
  GET DIAGNOSTICS n = ROW_COUNT;
  UPDATE public.memberships SET status = 'active' WHERE status = 'pending' AND start_date <= _today AND end_date >= _today
    AND EXISTS (SELECT 1 FROM public.payments p WHERE p.membership_id = memberships.id AND p.status = 'confirmed');
  RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.refresh_membership_statuses(date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.can_access_plan(uuid), public.can_edit_plan(uuid), public.has_role(uuid, public.app_role), public.is_staff(uuid), public.is_trainer_of(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE INDEX ON public.announcement_reads(member_id);
CREATE INDEX ON public.memberships(plan_id);
CREATE INDEX ON public.payments(membership_id);
CREATE INDEX ON public.payments(plan_id);
CREATE INDEX ON public.workout_plans(trainer_id);
CREATE INDEX ON public.workout_plans(template_id);
DROP POLICY "public read active plans" ON public.membership_plans;
CREATE POLICY "anyone reads active plans" ON public.membership_plans FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY "admin reads all plans" ON public.membership_plans FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));


-- ============================================================================
-- GYM MEMBERSHIP: NEW SUPABASE PROJECT CORRECTIONS
-- Apply only to a brand-new Supabase project with no application tables.
-- ============================================================================

-- RLS policies invoke these SECURITY DEFINER helpers as the authenticated caller.
-- Explicit grants are required because the original migration revokes PUBLIC.
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_trainer_of(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_plan(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_edit_plan(uuid) TO authenticated;

-- The scheduled server job uses the service-role client. Do not grant this
-- function to anon or authenticated users.
GRANT EXECUTE ON FUNCTION public.refresh_membership_statuses(date) TO service_role;

-- The payment trigger must write its audit row even though ordinary users
-- cannot insert directly into audit_logs. SECURITY DEFINER lets the trigger
-- write using the function owner's privileges; the fixed search_path limits
-- object-shadowing risk.
CREATE OR REPLACE FUNCTION public.guard_payment_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Payment corrections are append-only: the only permitted update is
  -- confirmed -> voided. All original payment details remain immutable.
  IF OLD.status <> 'confirmed' OR NEW.status <> 'voided' THEN
    RAISE EXCEPTION 'A payment can only be voided once';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.member_id IS DISTINCT FROM OLD.member_id
     OR NEW.membership_id IS DISTINCT FROM OLD.membership_id
     OR NEW.plan_id IS DISTINCT FROM OLD.plan_id
     OR NEW.amount_paise IS DISTINCT FROM OLD.amount_paise
     OR NEW.paid_on IS DISTINCT FROM OLD.paid_on
     OR NEW.method IS DISTINCT FROM OLD.method
     OR NEW.reference IS DISTINCT FROM OLD.reference
     OR NEW.notes IS DISTINCT FROM OLD.notes
     OR NEW.corrects_payment_id IS DISTINCT FROM OLD.corrects_payment_id
     OR NEW.recorded_by IS DISTINCT FROM OLD.recorded_by
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Payments cannot be edited; void and record a correction instead';
  END IF;

  INSERT INTO public.audit_logs(actor_id, action, entity, entity_id, before, after)
  VALUES (auth.uid(), 'payment.void', 'payment', OLD.id, to_jsonb(OLD), to_jsonb(NEW));

  RETURN NEW;
END;
$$;

-- A member may mark an announcement as read only if it is published.
DROP POLICY IF EXISTS "mark own read" ON public.announcement_reads;
CREATE POLICY "mark own published read" ON public.announcement_reads
  FOR INSERT TO authenticated
  WITH CHECK (
    member_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.announcements a
      WHERE a.id = announcement_id
        AND a.status = 'published'
    )
  );

-- Count both expired and newly activated memberships in the return value.
-- Activation still requires a confirmed payment for the membership.
CREATE OR REPLACE FUNCTION public.refresh_membership_statuses(
  _today date DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  expired_count integer := 0;
  activated_count integer := 0;
BEGIN
  UPDATE public.memberships
  SET status = 'expired'
  WHERE status = 'active'
    AND end_date < _today;
  GET DIAGNOSTICS expired_count = ROW_COUNT;

  UPDATE public.memberships
  SET status = 'active'
  WHERE status = 'pending'
    AND start_date <= _today
    AND end_date >= _today
    AND EXISTS (
      SELECT 1
      FROM public.payments p
      WHERE p.membership_id = memberships.id
        AND p.status = 'confirmed'
    );
  GET DIAGNOSTICS activated_count = ROW_COUNT;

  RETURN expired_count + activated_count;
END;
$$;

REVOKE ALL ON FUNCTION public.refresh_membership_statuses(date)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_membership_statuses(date)
  TO service_role;

-- Atomic first-admin role claim. The application must call this RPC after
-- creating the Auth user instead of inserting user_roles directly.
-- The advisory transaction lock serializes competing setup requests.
CREATE OR REPLACE FUNCTION public.claim_first_admin(_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('gym_membership_first_admin'));

  IF EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE role = 'admin'
  ) THEN
    RAISE EXCEPTION 'First admin setup is already complete';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM auth.users
    WHERE id = _user_id
  ) THEN
    RAISE EXCEPTION 'Auth user does not exist';
  END IF;

  INSERT INTO public.user_roles(user_id, role)
  VALUES (_user_id, 'admin');
END;
$$;

REVOKE ALL ON FUNCTION public.claim_first_admin(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_first_admin(uuid)
  TO service_role;

-- Tighten direct access to helper/trigger functions. Trigger functions remain
-- callable by PostgreSQL triggers; application users do not need direct EXECUTE.
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_profile_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_payment_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Reassert RLS on every application table (safe even if already enabled).
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trainers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trainer_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gym_settings ENABLE ROW LEVEL SECURITY;

-- Ensure the service role has the intended server-side privileges.
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- IMPORTANT APPLICATION FOLLOW-UP:
-- Update src/lib/setup.functions.ts to call:
--   supabaseAdmin.rpc("claim_first_admin", { _user_id: created.user.id })
-- instead of inserting directly into user_roles. If the RPC fails, delete
-- the just-created Auth user as the existing code already does.
