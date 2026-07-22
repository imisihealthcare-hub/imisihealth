
-- Restrict anon column access on providers: hide nin, phone_number, address, verification_notes, license_url
REVOKE SELECT ON public.providers FROM anon;
GRANT SELECT (id, user_id, full_name, provider_type, verification_status, latitude, longitude, available_hours, created_at, updated_at) ON public.providers TO anon;

-- Restrict anon column access on provider_ratings: hide user_id
REVOKE SELECT ON public.provider_ratings FROM anon;
GRANT SELECT (id, provider_identifier, rating, review_text, created_at, updated_at) ON public.provider_ratings TO anon;
