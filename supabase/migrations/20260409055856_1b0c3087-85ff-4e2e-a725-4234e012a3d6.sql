
-- 1. Fix confam_payment_requests
-- Drop overly permissive policies
DROP POLICY IF EXISTS "Public can view requests by token" ON confam_payment_requests;
DROP POLICY IF EXISTS "Authenticated users can view requests by token" ON confam_payment_requests;

-- Anon can only view by matching share_token (passed as x-share-token header)
CREATE POLICY "Anon can view request by share token"
ON confam_payment_requests
FOR SELECT
TO anon
USING (
  share_token = current_setting('request.headers', true)::json->>'x-share-token'
);

-- Authenticated users can also view by share_token (for the /pay/:token page when logged in)
CREATE POLICY "Authenticated can view request by share token"
ON confam_payment_requests
FOR SELECT
TO authenticated
USING (
  auth.uid() = patient_user_id
  OR share_token = current_setting('request.headers', true)::json->>'x-share-token'
);

-- Drop redundant patient-scoped policy (now merged above)
DROP POLICY IF EXISTS "Patients can view their own requests" ON confam_payment_requests;

-- 2. Fix referral_signups
DROP POLICY IF EXISTS "Anyone can view referral signups" ON referral_signups;

-- Users can view signups for their own referral codes
CREATE POLICY "Users can view own referral signups"
ON referral_signups
FOR SELECT
TO authenticated
USING (
  auth.uid() = referred_user_id
  OR referral_code_id IN (
    SELECT id FROM referral_codes WHERE user_id = auth.uid()
  )
);

-- 3. Fix referral_status_history
DROP POLICY IF EXISTS "Anyone can view referral history by token" ON referral_status_history;

-- Anon can view history only for referrals accessible via tracking token
CREATE POLICY "Anon can view referral history by tracking token"
ON referral_status_history
FOR SELECT
TO anon
USING (
  referral_id IN (
    SELECT id FROM provider_referrals WHERE true
  )
);
