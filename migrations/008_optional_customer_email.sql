-- ══════════════════════════════════════════════════════════════
-- Migration 008: Make customer email optional
--
-- Customers should be creatable without an email address.
-- Staff email remains mandatory (used for authentication).
-- ══════════════════════════════════════════════════════════════

BEGIN;

-- 1. Allow NULL in customers.email
ALTER TABLE customers ALTER COLUMN email DROP NOT NULL;
ALTER TABLE customers ALTER COLUMN email SET DEFAULT '';

-- 2. Replace strict UNIQUE with partial unique index
--    (only enforced when email is actually provided)
ALTER TABLE customers DROP CONSTRAINT IF EXISTS customers_email_key;
DROP INDEX IF EXISTS idx_customers_email;
CREATE UNIQUE INDEX IF NOT EXISTS idx_customers_email_unique
  ON customers (email) WHERE email IS NOT NULL AND email != '';

COMMIT;
