
-- Super admins can manage roles
CREATE POLICY "Super admins can manage roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'super_admin'::app_role));

-- Super admins can view all providers
CREATE POLICY "Super admins can view all providers"
ON public.providers
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'::app_role));

-- Super admins can update all providers
CREATE POLICY "Super admins can update all providers"
ON public.providers
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'::app_role));

-- Super admins can view audit logs
CREATE POLICY "Super admins can view audit logs"
ON public.health_data_audit_log
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'::app_role));

-- Super admins can view all appointments
CREATE POLICY "Super admins can view all appointments"
ON public.appointments
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'::app_role));

-- Super admins can manage reminders
CREATE POLICY "Super admins can manage reminders"
ON public.appointment_reminders
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'::app_role));
