
CREATE TABLE public.fixed_savings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  duration text NOT NULL DEFAULT 'monthly',
  interest_rate numeric NOT NULL DEFAULT 0,
  start_date timestamp with time zone NOT NULL DEFAULT now(),
  maturity_date timestamp with time zone NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.fixed_savings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own fixed savings"
  ON public.fixed_savings FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own fixed savings"
  ON public.fixed_savings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own fixed savings"
  ON public.fixed_savings FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE TRIGGER update_fixed_savings_updated_at
  BEFORE UPDATE ON public.fixed_savings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
