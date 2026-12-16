-- PostgreSQL Migration: 007_tighten_rls
-- Replaces overly permissive "authenticated = full CRUD" policies
-- with role-aware policies that check JSONB permissions via staff → roles.
-- API routes use service_role (bypasses RLS), so these policies protect
-- against direct client-side Supabase access.

BEGIN;

-- ══════════════════════════════════════════════════════════════
-- 1. HELPER FUNCTION: check permission from auth.uid()
-- ══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.has_permission(perm TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM staff s
    JOIN roles r ON s.role_id = r.id
    WHERE s.auth_id = auth.uid()
      AND s.status = 'active'
      AND (r.permissions->>perm)::boolean = true
  );
$$;

-- Helper: check if current user is active staff
CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM staff
    WHERE auth_id = auth.uid()
      AND status = 'active'
  );
$$;

-- ══════════════════════════════════════════════════════════════
-- 2. DROP old blanket policies
-- ══════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS categories_auth_all ON categories;
DROP POLICY IF EXISTS products_auth_all ON products;
DROP POLICY IF EXISTS staff_auth_all ON staff;
DROP POLICY IF EXISTS customers_auth_all ON customers;
DROP POLICY IF EXISTS orders_auth_all ON orders;
DROP POLICY IF EXISTS order_items_auth_all ON order_items;
DROP POLICY IF EXISTS payments_auth_all ON payments;
DROP POLICY IF EXISTS stock_transactions_auth_all ON stock_transactions;
DROP POLICY IF EXISTS tables_auth_all ON restaurant_tables;
DROP POLICY IF EXISTS kitchen_orders_auth_all ON kitchen_orders;
DROP POLICY IF EXISTS kitchen_order_items_auth_all ON kitchen_order_items;
DROP POLICY IF EXISTS shifts_auth_all ON shifts;
DROP POLICY IF EXISTS settings_auth_all ON settings;

-- Also drop the anon select on staff from migration 004 (replaced below)
DROP POLICY IF EXISTS staff_anon_select ON staff;

-- ══════════════════════════════════════════════════════════════
-- 3. CATEGORIES
-- ══════════════════════════════════════════════════════════════

-- Read: any active staff (needed for POS category display)
CREATE POLICY categories_auth_select ON categories
  FOR SELECT TO authenticated
  USING (is_active_staff());

-- Write: manageCategories permission
CREATE POLICY categories_auth_insert ON categories
  FOR INSERT TO authenticated
  WITH CHECK (has_permission('manageCategories'));

CREATE POLICY categories_auth_update ON categories
  FOR UPDATE TO authenticated
  USING (has_permission('manageCategories'))
  WITH CHECK (has_permission('manageCategories'));

CREATE POLICY categories_auth_delete ON categories
  FOR DELETE TO authenticated
  USING (has_permission('manageCategories'));

-- ══════════════════════════════════════════════════════════════
-- 4. PRODUCTS
-- ══════════════════════════════════════════════════════════════

-- Read: any active staff (needed for POS)
CREATE POLICY products_auth_select ON products
  FOR SELECT TO authenticated
  USING (is_active_staff());

-- Write: manageProducts permission
CREATE POLICY products_auth_insert ON products
  FOR INSERT TO authenticated
  WITH CHECK (has_permission('manageProducts'));

CREATE POLICY products_auth_update ON products
  FOR UPDATE TO authenticated
  USING (has_permission('manageProducts'))
  WITH CHECK (has_permission('manageProducts'));

CREATE POLICY products_auth_delete ON products
  FOR DELETE TO authenticated
  USING (has_permission('manageProducts'));

-- ══════════════════════════════════════════════════════════════
-- 5. STAFF
-- ══════════════════════════════════════════════════════════════

-- Read own record: always (every staff can see their own profile)
CREATE POLICY staff_auth_select_own ON staff
  FOR SELECT TO authenticated
  USING (auth_id = auth.uid());

-- Read all: staff permission
CREATE POLICY staff_auth_select_all ON staff
  FOR SELECT TO authenticated
  USING (has_permission('staff'));

-- Write: manageStaff permission only
CREATE POLICY staff_auth_insert ON staff
  FOR INSERT TO authenticated
  WITH CHECK (has_permission('manageStaff'));

CREATE POLICY staff_auth_update ON staff
  FOR UPDATE TO authenticated
  USING (has_permission('manageStaff'))
  WITH CHECK (has_permission('manageStaff'));

CREATE POLICY staff_auth_delete ON staff
  FOR DELETE TO authenticated
  USING (has_permission('manageStaff'));

-- ══════════════════════════════════════════════════════════════
-- 6. CUSTOMERS
-- ══════════════════════════════════════════════════════════════

CREATE POLICY customers_auth_select ON customers
  FOR SELECT TO authenticated
  USING (has_permission('customers'));

CREATE POLICY customers_auth_insert ON customers
  FOR INSERT TO authenticated
  WITH CHECK (has_permission('customers'));

CREATE POLICY customers_auth_update ON customers
  FOR UPDATE TO authenticated
  USING (has_permission('customers'))
  WITH CHECK (has_permission('customers'));

CREATE POLICY customers_auth_delete ON customers
  FOR DELETE TO authenticated
  USING (has_permission('customers'));

-- ══════════════════════════════════════════════════════════════
-- 7. ORDERS
-- ══════════════════════════════════════════════════════════════

-- Read: sales or pos permission
CREATE POLICY orders_auth_select ON orders
  FOR SELECT TO authenticated
  USING (has_permission('sales') OR has_permission('pos'));

-- Insert: pos permission (creating orders)
CREATE POLICY orders_auth_insert ON orders
  FOR INSERT TO authenticated
  WITH CHECK (has_permission('pos'));

-- Update: sales permission (cancellation, status changes)
CREATE POLICY orders_auth_update ON orders
  FOR UPDATE TO authenticated
  USING (has_permission('sales'))
  WITH CHECK (has_permission('sales'));

-- No direct delete on orders (cancel instead)

-- ══════════════════════════════════════════════════════════════
-- 8. ORDER ITEMS
-- ══════════════════════════════════════════════════════════════

CREATE POLICY order_items_auth_select ON order_items
  FOR SELECT TO authenticated
  USING (has_permission('sales') OR has_permission('pos'));

CREATE POLICY order_items_auth_insert ON order_items
  FOR INSERT TO authenticated
  WITH CHECK (has_permission('pos'));

-- ══════════════════════════════════════════════════════════════
-- 9. PAYMENTS
-- ══════════════════════════════════════════════════════════════

CREATE POLICY payments_auth_select ON payments
  FOR SELECT TO authenticated
  USING (has_permission('sales') OR has_permission('pos'));

CREATE POLICY payments_auth_insert ON payments
  FOR INSERT TO authenticated
  WITH CHECK (has_permission('pos'));

CREATE POLICY payments_auth_update ON payments
  FOR UPDATE TO authenticated
  USING (has_permission('sales'))
  WITH CHECK (has_permission('sales'));

-- ══════════════════════════════════════════════════════════════
-- 10. STOCK TRANSACTIONS
-- ══════════════════════════════════════════════════════════════

CREATE POLICY stock_transactions_auth_select ON stock_transactions
  FOR SELECT TO authenticated
  USING (has_permission('inventory') OR has_permission('pos'));

CREATE POLICY stock_transactions_auth_insert ON stock_transactions
  FOR INSERT TO authenticated
  WITH CHECK (has_permission('pos') OR has_permission('inventory'));

-- ══════════════════════════════════════════════════════════════
-- 11. RESTAURANT TABLES
-- ══════════════════════════════════════════════════════════════

CREATE POLICY tables_auth_select ON restaurant_tables
  FOR SELECT TO authenticated
  USING (has_permission('tables'));

CREATE POLICY tables_auth_insert ON restaurant_tables
  FOR INSERT TO authenticated
  WITH CHECK (has_permission('manageTables'));

CREATE POLICY tables_auth_update ON restaurant_tables
  FOR UPDATE TO authenticated
  USING (has_permission('tables'))
  WITH CHECK (has_permission('tables'));

CREATE POLICY tables_auth_delete ON restaurant_tables
  FOR DELETE TO authenticated
  USING (has_permission('manageTables'));

-- ══════════════════════════════════════════════════════════════
-- 12. KITCHEN ORDERS
-- ══════════════════════════════════════════════════════════════

CREATE POLICY kitchen_orders_auth_select ON kitchen_orders
  FOR SELECT TO authenticated
  USING (has_permission('kitchen') OR has_permission('pos'));

CREATE POLICY kitchen_orders_auth_insert ON kitchen_orders
  FOR INSERT TO authenticated
  WITH CHECK (has_permission('kitchen') OR has_permission('pos'));

CREATE POLICY kitchen_orders_auth_update ON kitchen_orders
  FOR UPDATE TO authenticated
  USING (has_permission('kitchen') OR has_permission('pos'))
  WITH CHECK (has_permission('kitchen') OR has_permission('pos'));

-- ══════════════════════════════════════════════════════════════
-- 13. KITCHEN ORDER ITEMS
-- ══════════════════════════════════════════════════════════════

CREATE POLICY kitchen_order_items_auth_select ON kitchen_order_items
  FOR SELECT TO authenticated
  USING (has_permission('kitchen') OR has_permission('pos'));

CREATE POLICY kitchen_order_items_auth_insert ON kitchen_order_items
  FOR INSERT TO authenticated
  WITH CHECK (has_permission('kitchen') OR has_permission('pos'));

-- ══════════════════════════════════════════════════════════════
-- 14. SHIFTS
-- ══════════════════════════════════════════════════════════════

CREATE POLICY shifts_auth_select ON shifts
  FOR SELECT TO authenticated
  USING (has_permission('shifts'));

CREATE POLICY shifts_auth_insert ON shifts
  FOR INSERT TO authenticated
  WITH CHECK (has_permission('shifts'));

CREATE POLICY shifts_auth_update ON shifts
  FOR UPDATE TO authenticated
  USING (has_permission('shifts'))
  WITH CHECK (has_permission('shifts'));

-- ══════════════════════════════════════════════════════════════
-- 15. SETTINGS
-- ══════════════════════════════════════════════════════════════

-- Read: any active staff
CREATE POLICY settings_auth_select ON settings
  FOR SELECT TO authenticated
  USING (is_active_staff());

-- Write: manageSettings permission only
CREATE POLICY settings_auth_update ON settings
  FOR UPDATE TO authenticated
  USING (has_permission('manageSettings'))
  WITH CHECK (has_permission('manageSettings'));

COMMIT;
