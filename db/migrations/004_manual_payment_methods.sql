BEGIN;

CREATE TABLE IF NOT EXISTS payment_method_settings (
  method_code VARCHAR(24) PRIMARY KEY
    CHECK (method_code IN ('bank_transfer', 'easypaisa', 'nayapay', 'jazzcash', 'sadapay')),
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  account_title VARCHAR(160) NOT NULL DEFAULT '',
  account_identifier VARCHAR(160) NOT NULL DEFAULT '',
  instructions VARCHAR(500) NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    NOT is_enabled
    OR (length(btrim(account_title)) > 0 AND length(btrim(account_identifier)) > 0)
  )
);

INSERT INTO payment_method_settings (method_code)
VALUES
  ('bank_transfer'),
  ('easypaisa'),
  ('nayapay'),
  ('jazzcash'),
  ('sadapay')
ON CONFLICT (method_code) DO NOTHING;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payment_status VARCHAR(30) NOT NULL DEFAULT 'due_on_delivery',
  ADD COLUMN IF NOT EXISTS payment_reference VARCHAR(120),
  ADD COLUMN IF NOT EXISTS payment_account_title_snapshot VARCHAR(160),
  ADD COLUMN IF NOT EXISTS payment_account_identifier_snapshot VARCHAR(160),
  ADD COLUMN IF NOT EXISTS payment_instructions_snapshot VARCHAR(500),
  ADD COLUMN IF NOT EXISTS payment_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS payment_verified_by INT REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS inventory_released_at TIMESTAMPTZ;

UPDATE orders
SET payment_status = 'cancelled'
WHERE status = 'cancelled';

UPDATE orders
SET payment_status = 'awaiting_verification'
WHERE status <> 'cancelled'
  AND payment_method <> 'COD';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'orders_payment_status_allowed_check'
      AND conrelid = 'orders'::regclass
  ) THEN
    ALTER TABLE orders
      ADD CONSTRAINT orders_payment_status_allowed_check
      CHECK (payment_status IN (
        'due_on_delivery',
        'awaiting_verification',
        'paid',
        'rejected',
        'cancelled'
      ));
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_orders_payment_review
  ON orders(payment_status, created_at DESC)
  WHERE payment_status = 'awaiting_verification';

COMMIT;
