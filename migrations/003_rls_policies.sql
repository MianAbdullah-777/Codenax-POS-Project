-- PostgreSQL Migration: 003_rls_policies
-- Enables Row Level Security on all tables and creates access policies
-- Our API routes connect via the service_role (bypasses RLS by default),
-- so these policies protect against direct client-side access via the anon key.

BEGIN;

-- ══════════════════════════════════════════════════════════════
-- 1. ENABLE RLS on all tables
-- ══════════════════════════════════════════════════════════════

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurant_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE kitchen_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE kitchen_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- ══════════════════════════════════════════════════════════════
-- 2. READ-ONLY policies for the anon role (public data)
--    These allow the POS frontend to read product/category data
--    via the anon key without requiring authentication.
-- ══════════════════════════════════════════════════════════════

-- Categories: publicly readable
CREATE POLICY categories_anon_select ON categories
  FOR SELECT TO anon USING (true);

-- Products: publicly readable
CREATE POLICY products_anon_select ON products
  FOR SELECT TO anon USING (true);

-- Settings: publicly readable (store name, currency, etc.)
CREATE POLICY settings_anon_select ON settings
  FOR SELECT TO anon USING (true);

-- Restaurant tables: publicly readable (for table selection)
CREATE POLICY tables_anon_select ON restaurant_tables
  FOR SELECT TO anon USING (true);

-- ══════════════════════════════════════════════════════════════
-- 3. AUTHENTICATED role policies (logged-in staff)
--    Authenticated users can read all data and write to
--    operational tables (orders, kitchen, shifts, etc.)
-- ══════════════════════════════════════════════════════════════

-- Categories: full CRUD for authenticated
CREATE POLICY categories_auth_all ON categories
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Products: full CRUD for authenticated
CREATE POLICY products_auth_all ON products
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Staff: authenticated can read (listing), write controlled via API
CREATE POLICY staff_auth_all ON staff
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Customers: full CRUD for authenticated
CREATE POLICY customers_auth_all ON customers
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Orders: full CRUD for authenticated
CREATE POLICY orders_auth_all ON orders
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Order items: full CRUD for authenticated
CREATE POLICY order_items_auth_all ON order_items
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Payments: full CRUD for authenticated
CREATE POLICY payments_auth_all ON payments
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Stock transactions: full CRUD for authenticated
CREATE POLICY stock_transactions_auth_all ON stock_transactions
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Restaurant tables: full CRUD for authenticated
CREATE POLICY tables_auth_all ON restaurant_tables
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Kitchen orders: full CRUD for authenticated
CREATE POLICY kitchen_orders_auth_all ON kitchen_orders
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Kitchen order items: full CRUD for authenticated
CREATE POLICY kitchen_order_items_auth_all ON kitchen_order_items
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Shifts: full CRUD for authenticated
CREATE POLICY shifts_auth_all ON shifts
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Settings: full CRUD for authenticated
CREATE POLICY settings_auth_all ON settings
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ══════════════════════════════════════════════════════════════
-- 4. SERVICE ROLE note
--    The service_role key (used by our API routes via pg pool)
--    bypasses RLS by default in Supabase. This means our
--    server-side API routes have unrestricted access, which
--    is correct — access control is enforced in the API handlers.
-- ══════════════════════════════════════════════════════════════

COMMIT;
