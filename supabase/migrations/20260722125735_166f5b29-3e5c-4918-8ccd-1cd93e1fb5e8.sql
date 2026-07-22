
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO anon, authenticated, service_role;

DROP FUNCTION IF EXISTS public.has_active_ehr_consent(uuid, uuid, text);

ALTER FUNCTION public.has_role(uuid, app_role) SET SCHEMA private;
ALTER FUNCTION public.has_active_ehr_consent(uuid, uuid, text, uuid) SET SCHEMA private;
ALTER FUNCTION public.provider_has_appointment_with_patient(uuid, uuid) SET SCHEMA private;
ALTER FUNCTION public.provider_has_facility_affiliation(uuid, uuid) SET SCHEMA private;
ALTER FUNCTION public.patient_has_appointment_with_provider(uuid, uuid) SET SCHEMA private;
ALTER FUNCTION public.log_referral_status_change() SET SCHEMA private;
ALTER FUNCTION public.log_referral_creation() SET SCHEMA private;
ALTER FUNCTION public.handle_new_user() SET SCHEMA private;
ALTER FUNCTION public.notify_b2b_webhook() SET SCHEMA private;

ALTER FUNCTION public.find_nearby_providers(numeric, numeric, text, integer) SECURITY INVOKER;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public, private
AS $$ SELECT private.has_role(_user_id, _role) $$;

CREATE OR REPLACE FUNCTION public.has_active_ehr_consent(
  _patient_id uuid, _provider_user_id uuid, _resource_type text DEFAULT NULL, _facility_id uuid DEFAULT NULL
) RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public, private
AS $$ SELECT private.has_active_ehr_consent(_patient_id, _provider_user_id, _resource_type, _facility_id) $$;

CREATE OR REPLACE FUNCTION public.provider_has_appointment_with_patient(_provider_user_id uuid, _patient_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public, private
AS $$ SELECT private.provider_has_appointment_with_patient(_provider_user_id, _patient_id) $$;

GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_active_ehr_consent(uuid, uuid, text, uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.provider_has_appointment_with_patient(uuid, uuid) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Anyone can read settings" ON public.platform_settings;
CREATE POLICY "Authenticated users can read settings"
  ON public.platform_settings FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Anyone can view referral by tracking token" ON public.provider_referrals;
DROP POLICY IF EXISTS "Anon can view referral history by tracking token" ON public.referral_status_history;

DROP POLICY IF EXISTS "Anyone can view referral codes" ON public.referral_codes;
CREATE POLICY "Users can view their own referral code"
  ON public.referral_codes FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Patients can view reminders for their appointments"
  ON public.appointment_reminders FOR SELECT TO authenticated
  USING (
    appointment_id IN (
      SELECT a.id FROM public.appointments a
      JOIN public.patients p ON p.id = a.patient_id
      WHERE p.user_id = auth.uid()
    )
  );

CREATE POLICY "Providers can view reminders for their appointments"
  ON public.appointment_reminders FOR SELECT TO authenticated
  USING (
    appointment_id IN (
      SELECT a.id FROM public.appointments a
      JOIN public.providers pr ON pr.id = a.provider_id
      WHERE pr.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Anyone can submit DOT HMO enrollment" ON public.dot_hmo_enrollments;
CREATE POLICY "Anyone can submit unpaid DOT HMO enrollment"
  ON public.dot_hmo_enrollments FOR INSERT TO anon, authenticated
  WITH CHECK (
    payment_status = 'pending_payment'::dot_hmo_payment_status
    AND paid_at IS NULL
    AND welcome_sent_at IS NULL
    AND payment_reference IS NULL
  );
