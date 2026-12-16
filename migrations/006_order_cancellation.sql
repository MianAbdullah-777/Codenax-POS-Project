-- PostgreSQL Migration: 006_order_cancellation
-- Adds cancellation tracking columns and constrains order status values

BEGIN;

-- ── Add cancellation metadata to orders ──
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancelled_by INTEGER REFERENCES staff(id) ON DELETE SET NULL;

-- ── Constrain order status to known values ──
-- Drop any existing constraint first (safe if none exists)
DO $$ BEGIN
  ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
EXCEPTION WHEN undefined_object THEN NULL;
END $$;

ALTER TABLE orders
  ADD CONSTRAINT orders_status_check
  CHECK (status IN ('completed', 'cancelled', 'pending', 'refunded'));

-- ── Index for status filtering ──
CREATE INDEX IF NOT EXISTS idx_orders_cancelled_at ON orders(cancelled_at) WHERE cancelled_at IS NOT NULL;

COMMIT;
