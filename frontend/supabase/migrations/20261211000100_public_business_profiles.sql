-- Public profiles and approved proposal summaries are readable without an account.
-- Private businesses and non-approved proposals remain owner-only.
DROP POLICY IF EXISTS "Public businesses are readable" ON public.businesses;
CREATE POLICY "Public businesses are readable"
  ON public.businesses FOR SELECT TO anon, authenticated
  USING (visibility = 'public');

DROP POLICY IF EXISTS "Public approved proposals are readable" ON public.funding_proposals;
CREATE POLICY "Public approved proposals are readable"
  ON public.funding_proposals FOR SELECT TO anon, authenticated
  USING (
    status = 'approved' AND EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = funding_proposals.business_id AND b.visibility = 'public'
    )
  );

REVOKE SELECT ON public.businesses, public.funding_proposals FROM anon;
GRANT SELECT (id, name, description, category, country, city, verification_status, visibility, created_at, updated_at)
  ON public.businesses TO anon;
GRANT SELECT (id, business_id, title, summary, requested_amount, token_mint,
  entrepreneur_profit_share_bps, term_months, status, submitted_at)
  ON public.funding_proposals TO anon;

CREATE OR REPLACE VIEW public.public_business_profiles WITH (security_invoker = true) AS
  SELECT id, name, description, category, country, city, verification_status, created_at, updated_at
  FROM public.businesses
  WHERE visibility = 'public';
CREATE OR REPLACE VIEW public.public_funding_proposals WITH (security_invoker = true) AS
  SELECT p.id, p.business_id, p.title, p.summary, p.requested_amount::text AS requested_amount, p.token_mint,
    p.entrepreneur_profit_share_bps, p.term_months, p.submitted_at
  FROM public.funding_proposals p
  WHERE p.status = 'approved' AND EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = p.business_id AND b.visibility = 'public'
  );
GRANT SELECT ON public.public_business_profiles, public.public_funding_proposals TO anon, authenticated;
