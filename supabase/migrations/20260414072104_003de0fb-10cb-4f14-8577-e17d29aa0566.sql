
-- Function to notify webhook on appointment status change
CREATE OR REPLACE FUNCTION public.notify_b2b_webhook()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  payload jsonb;
  edge_url text;
BEGIN
  -- Only fire on status changes
  IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NEW;
  END IF;

  -- Build payload
  payload := jsonb_build_object(
    'appointment_id', NEW.id,
    'old_status', OLD.status,
    'new_status', NEW.status
  );

  -- Call edge function via pg_net
  edge_url := rtrim(current_setting('app.settings.supabase_url', true), '/') 
    || '/functions/v1/marketplace-webhook';

  PERFORM net.http_post(
    url := edge_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.supabase_anon_key', true)
    ),
    body := payload
  );

  RETURN NEW;
END;
$$;

-- Attach trigger to appointments table
CREATE TRIGGER trg_b2b_webhook_on_status_change
AFTER UPDATE OF status ON public.appointments
FOR EACH ROW
EXECUTE FUNCTION public.notify_b2b_webhook();
