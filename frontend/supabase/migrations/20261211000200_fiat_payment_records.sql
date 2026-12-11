-- Fiat payment attempts are separate from the public, indexer-owned Solana transaction ledger.
-- Only trusted server-side provider verification/webhook handlers may create or update records.
CREATE TABLE IF NOT EXISTS public.fiat_payment_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  opportunity_id text NOT NULL CHECK (length(trim(opportunity_id)) BETWEEN 1 AND 160),
  payment_provider text NOT NULL CHECK (length(trim(payment_provider)) BETWEEN 1 AND 80),
  payment_method text NOT NULL CHECK (payment_method IN ('mobile_money', 'bank')),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  amount numeric(20, 6) NOT NULL CHECK (amount > 0),
  payment_reference text NOT NULL UNIQUE,
  payment_status text NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'processing', 'confirmed', 'failed', 'cancelled', 'refunded')),
  provider_transaction_reference text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS fiat_payment_records_user_created_idx
  ON public.fiat_payment_records (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS fiat_payment_records_opportunity_created_idx
  ON public.fiat_payment_records (opportunity_id, created_at DESC);

ALTER TABLE public.fiat_payment_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read their own fiat payment records" ON public.fiat_payment_records;
CREATE POLICY "Users read their own fiat payment records"
  ON public.fiat_payment_records FOR SELECT TO authenticated
  USING (user_id = auth.uid());
GRANT SELECT ON public.fiat_payment_records TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.fiat_payment_records FROM anon, authenticated;
GRANT ALL ON public.fiat_payment_records TO service_role;

CREATE OR REPLACE FUNCTION public.touch_fiat_payment_record_updated_at()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS touch_fiat_payment_record_updated_at ON public.fiat_payment_records;
CREATE TRIGGER touch_fiat_payment_record_updated_at
  BEFORE UPDATE ON public.fiat_payment_records
  FOR EACH ROW EXECUTE FUNCTION public.touch_fiat_payment_record_updated_at();
