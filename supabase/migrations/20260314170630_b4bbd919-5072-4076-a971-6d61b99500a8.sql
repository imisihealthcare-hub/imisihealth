
-- Referral status history for timeline tracking
CREATE TABLE public.referral_status_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  referral_id UUID NOT NULL REFERENCES public.provider_referrals(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  notes TEXT,
  changed_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.referral_status_history ENABLE ROW LEVEL SECURITY;

-- Both referring and receiving providers can view history
CREATE POLICY "Providers can view referral history" ON public.referral_status_history
  FOR SELECT TO authenticated
  USING (
    referral_id IN (
      SELECT id FROM public.provider_referrals
      WHERE referring_provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
         OR receiving_provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
    )
  );

-- Providers involved can insert history
CREATE POLICY "Providers can insert referral history" ON public.referral_status_history
  FOR INSERT TO authenticated
  WITH CHECK (
    referral_id IN (
      SELECT id FROM public.provider_referrals
      WHERE referring_provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
         OR receiving_provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
    )
  );

-- Auto-log status changes via trigger
CREATE OR REPLACE FUNCTION public.log_referral_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.referral_status_history (referral_id, status, changed_by)
    VALUES (NEW.id, NEW.status, auth.uid());
  END IF;
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_referral_status_change
  BEFORE UPDATE ON public.provider_referrals
  FOR EACH ROW
  EXECUTE FUNCTION public.log_referral_status_change();

-- Auto-log initial creation
CREATE OR REPLACE FUNCTION public.log_referral_creation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.referral_status_history (referral_id, status, changed_by)
  VALUES (NEW.id, NEW.status, auth.uid());
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_referral_created
  AFTER INSERT ON public.provider_referrals
  FOR EACH ROW
  EXECUTE FUNCTION public.log_referral_creation();

-- Enable realtime for provider_referrals
ALTER PUBLICATION supabase_realtime ADD TABLE public.provider_referrals;
