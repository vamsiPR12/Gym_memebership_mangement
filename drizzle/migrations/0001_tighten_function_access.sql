REVOKE EXECUTE ON FUNCTION public.can_access_plan(uuid), public.can_edit_plan(uuid), public.has_role(uuid, public.app_role), public.is_staff(uuid), public.is_trainer_of(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE INDEX ON public.announcement_reads(member_id);
CREATE INDEX ON public.memberships(plan_id);
CREATE INDEX ON public.payments(membership_id);
CREATE INDEX ON public.payments(plan_id);
CREATE INDEX ON public.workout_plans(trainer_id);
CREATE INDEX ON public.workout_plans(template_id);