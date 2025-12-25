-- Add admin access to provider-licenses storage bucket
CREATE POLICY "Admins can view provider licenses"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'provider-licenses' 
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Add policy for users to view their own role
CREATE POLICY "Users can view their own role"
ON public.user_roles
FOR SELECT
USING (auth.uid() = user_id);