
-- Bug 7: Allow providers to read patient data for patients they have appointments with
CREATE POLICY "Providers can view patients they have appointments with"
ON public.patients
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT a.patient_id FROM public.appointments a
    WHERE a.provider_id IN (
      SELECT p.id FROM public.providers p WHERE p.user_id = auth.uid()
    )
  )
);

-- Bug 5: Allow providers to view all consultation notes for patients they have appointments with
CREATE POLICY "Providers can view notes for their patients"
ON public.consultation_notes
FOR SELECT
TO authenticated
USING (
  patient_id IN (
    SELECT a.patient_id FROM public.appointments a
    WHERE a.provider_id IN (
      SELECT p.id FROM public.providers p WHERE p.user_id = auth.uid()
    )
  )
);

-- Bug 4: Allow providers to insert prescription charges into patient wallets
CREATE POLICY "Providers can insert prescription charges"
ON public.wallet_transactions
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.providers p WHERE p.user_id = auth.uid()
  )
  AND type = 'prescription_charge'
  AND status = 'pending'
);
