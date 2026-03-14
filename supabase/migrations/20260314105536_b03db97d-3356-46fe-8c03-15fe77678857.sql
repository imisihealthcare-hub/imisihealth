
CREATE TABLE public.savings_auto_deductions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  goal_id uuid NOT NULL REFERENCES public.savings_goals(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  frequency text NOT NULL DEFAULT 'weekly',
  next_run_at timestamptz NOT NULL DEFAULT now(),
  is_active boolean NOT NULL DEFAULT true,
  last_run_at timestamptz,
  total_deducted numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(goal_id)
);

ALTER TABLE public.savings_auto_deductions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own auto-deductions" ON public.savings_auto_deductions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own auto-deductions" ON public.savings_auto_deductions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own auto-deductions" ON public.savings_auto_deductions
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own auto-deductions" ON public.savings_auto_deductions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER update_savings_auto_deductions_updated_at
  BEFORE UPDATE ON public.savings_auto_deductions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
