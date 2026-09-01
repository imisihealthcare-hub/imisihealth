CREATE TABLE public.confam_renewal_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL REFERENCES public.confam_enrollments(id) ON DELETE CASCADE,
  reminder_type text NOT NULL CHECK (reminder_type IN ('t_minus_30','t_minus_7','t_minus_1','expired')),
  channel text NOT NULL DEFAULT 'email',
  sent_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (enrollment_id, reminder_type)
);

GRANT SELECT ON public.confam_renewal_reminders TO authenticated;
GRANT ALL ON public.confam_renewal_reminders TO service_role;

ALTER TABLE public.confam_renewal_reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members and admins view confam renewal reminders"
ON public.confam_renewal_reminders FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.confam_enrollments e
    WHERE e.id = confam_renewal_reminders.enrollment_id
      AND e.user_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'super_admin')
);

CREATE INDEX idx_confam_renewal_reminders_enrollment ON public.confam_renewal_reminders(enrollment_id);