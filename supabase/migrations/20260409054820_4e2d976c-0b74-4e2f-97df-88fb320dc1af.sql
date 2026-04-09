
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Always create a profile
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (new.id, new.raw_user_meta_data ->> 'full_name');

  -- If the user signed up as a provider, create their provider record
  IF new.raw_user_meta_data ->> 'user_type' = 'provider' THEN
    INSERT INTO public.providers (user_id, full_name, phone_number, address, provider_type, nin)
    VALUES (
      new.id,
      COALESCE(new.raw_user_meta_data ->> 'full_name', ''),
      COALESCE(new.raw_user_meta_data ->> 'phone_number', ''),
      COALESCE(new.raw_user_meta_data ->> 'address', ''),
      (new.raw_user_meta_data ->> 'provider_type')::provider_type,
      ''
    );
  END IF;

  RETURN new;
END;
$$;
