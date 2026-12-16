-- PostgreSQL Migration: 005_orders_enhancements
-- Adds staff tracking, currency, line totals, and payment references

BEGIN;

-- ── Add staff_id to orders (who processed the order) ──
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS staff_id INTEGER REFERENCES staff(id) ON DELETE SET NULL;

-- ── Add currency to orders ──
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS currency VARCHAR(10) NOT NULL DEFAULT 'USD';

-- ── Add notes to orders (special instructions) ──
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS notes TEXT NOT NULL DEFAULT '';

-- ── Add line_total to order_items (snapshot of price * quantity) ──
ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS line_total NUMERIC(10,2);

-- Backfill line_total for existing rows
UPDATE order_items SET line_total = price * quantity WHERE line_total IS NULL;

-- ── Add transaction_reference to payments (card reference / receipt number) ──
ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS transaction_reference VARCHAR(100);

-- ── Add payment_date to payments ──
ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- ── Indexes ──
CREATE INDEX IF NOT EXISTS idx_orders_staff_id ON orders(staff_id);
CREATE INDEX IF NOT EXISTS idx_orders_currency ON orders(currency);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_date_time ON orders(date_time);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_method ON payments(method);

-- ── RLS policies for new columns (existing table policies cover these,
--    but ensure payments has RLS enabled) ──
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'payments' AND policyname = 'payments_anon_select'
  ) THEN
    CREATE POLICY payments_anon_select ON payments FOR SELECT TO anon USING (true);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'payments' AND policyname = 'payments_auth_all'
  ) THEN
    CREATE POLICY payments_auth_all ON payments FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'payments' AND policyname = 'payments_service_all'
  ) THEN
    CREATE POLICY payments_service_all ON payments FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
END $$;

COMMIT;
