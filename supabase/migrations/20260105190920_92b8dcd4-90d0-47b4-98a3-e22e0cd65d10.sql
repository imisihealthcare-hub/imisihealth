-- Create a function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  user_type text;
BEGIN
  -- Get user_type from metadata
  user_type := NEW.raw_user_meta_data->>'user_type';
  
  -- Create profile based on user type
  IF user_type = 'patient' THEN
    -- For patients, we need to handle the insert differently since NOK fields are required
    -- The actual patient profile with NOK info will be created/updated by the app
    -- We don't auto-insert patients here since they need NOK details from the form
    NULL;
  ELSIF user_type = 'provider' THEN
    -- For providers, we don't auto-insert since they need additional provider_type
    NULL;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for new user signups (if not exists)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- The real fix: Update RLS policies to allow inserts during signup
-- The issue is that after signUp, the session may not be active yet

-- For patients: Create a more permissive insert policy that allows the user_id to match
DROP POLICY IF EXISTS "Patients can insert their own profile" ON public.patients;
CREATE POLICY "Patients can insert their own profile" 
ON public.patients 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- For providers: Same fix
DROP POLICY IF EXISTS "Providers can insert their own profile" ON public.providers;
CREATE POLICY "Providers can insert their own profile" 
ON public.providers 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);