DROP POLICY "public read active plans" ON public.membership_plans;
CREATE POLICY "anyone reads active plans" ON public.membership_plans FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY "admin reads all plans" ON public.membership_plans FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));