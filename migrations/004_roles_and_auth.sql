-- PostgreSQL Migration: 004_roles_and_auth
-- Creates a proper roles table with permissions, links staff to Supabase Auth

BEGIN;

-- ══════════════════════════════════════════════════════════════
-- 1. ROLES TABLE
-- ══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  permissions JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed the 7 POS roles with their permission maps
INSERT INTO roles (name, description, permissions) VALUES
  ('admin', 'Full system access', '{
    "dashboard": true, "pos": true, "products": true, "categories": true,
    "inventory": true, "customers": true, "sales": true, "reports": true,
    "settings": true, "staff": true, "tables": true, "kitchen": true,
    "manageProducts": true, "manageCategories": true, "manageStaff": true,
    "manageSettings": true, "manageTables": true, "shifts": true
  }'::jsonb),
  ('manager', 'Management access without system settings', '{
    "dashboard": true, "pos": true, "products": true, "categories": true,
    "inventory": true, "customers": true, "sales": true, "reports": true,
    "settings": false, "staff": true, "tables": true, "kitchen": true,
    "manageProducts": true, "manageCategories": true, "manageStaff": false,
    "manageSettings": false, "manageTables": true, "shifts": true
  }'::jsonb),
  ('cashier', 'POS and sales access', '{
    "dashboard": true, "pos": true, "products": true, "categories": true,
    "inventory": false, "customers": true, "sales": true, "reports": false,
    "settings": false, "staff": false, "tables": true, "kitchen": false,
    "manageProducts": false, "manageCategories": false, "manageStaff": false,
    "manageSettings": false, "manageTables": false, "shifts": true
  }'::jsonb),
  ('waiter', 'Table and order access', '{
    "dashboard": true, "pos": true, "products": true, "categories": true,
    "inventory": false, "customers": false, "sales": false, "reports": false,
    "settings": false, "staff": false, "tables": true, "kitchen": true,
    "manageProducts": false, "manageCategories": false, "manageStaff": false,
    "manageSettings": false, "manageTables": false, "shifts": true
  }'::jsonb),
  ('chef', 'Kitchen access', '{
    "dashboard": true, "pos": false, "products": true, "categories": true,
    "inventory": true, "customers": false, "sales": false, "reports": false,
    "settings": false, "staff": false, "tables": false, "kitchen": true,
    "manageProducts": false, "manageCategories": false, "manageStaff": false,
    "manageSettings": false, "manageTables": false, "shifts": true
  }'::jsonb),
  ('host', 'Table and reservation access', '{
    "dashboard": true, "pos": false, "products": false, "categories": false,
    "inventory": false, "customers": true, "sales": false, "reports": false,
    "settings": false, "staff": false, "tables": true, "kitchen": false,
    "manageProducts": false, "manageCategories": false, "manageStaff": false,
    "manageSettings": false, "manageTables": true, "shifts": true
  }'::jsonb),
  ('security', 'View-only access', '{
    "dashboard": true, "pos": false, "products": false, "categories": false,
    "inventory": false, "customers": false, "sales": false, "reports": false,
    "settings": false, "staff": false, "tables": true, "kitchen": false,
    "manageProducts": false, "manageCategories": false, "manageStaff": false,
    "manageSettings": false, "manageTables": false, "shifts": true
  }'::jsonb)
ON CONFLICT (name) DO NOTHING;

-- ══════════════════════════════════════════════════════════════
-- 2. ADD auth_id AND role_id TO staff
-- ══════════════════════════════════════════════════════════════

-- Link to Supabase Auth user (nullable — existing staff may not have auth accounts yet)
ALTER TABLE staff
  ADD COLUMN IF NOT EXISTS auth_id UUID UNIQUE;

-- Link to roles table
ALTER TABLE staff
  ADD COLUMN IF NOT EXISTS role_id INTEGER;

-- Backfill role_id from existing role name
UPDATE staff s
SET role_id = r.id
FROM roles r
WHERE s.role = r.name
  AND s.role_id IS NULL;

-- Add FK constraint
ALTER TABLE staff
  ADD CONSTRAINT fk_staff_role
  FOREIGN KEY (role_id) REFERENCES roles(id)
  ON DELETE SET NULL;

-- ══════════════════════════════════════════════════════════════
-- 3. INDEXES
-- ══════════════════════════════════════════════════════════════

CREATE INDEX IF NOT EXISTS idx_staff_auth_id ON staff(auth_id);
CREATE INDEX IF NOT EXISTS idx_staff_role_id ON staff(role_id);
CREATE INDEX IF NOT EXISTS idx_roles_name ON roles(name);

-- ══════════════════════════════════════════════════════════════
-- 4. RLS on roles table
-- ══════════════════════════════════════════════════════════════

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

-- Roles are readable by everyone (needed for role display)
CREATE POLICY roles_anon_select ON roles
  FOR SELECT TO anon USING (true);

CREATE POLICY roles_auth_select ON roles
  FOR SELECT TO authenticated USING (true);

-- Only service_role (server API) can modify roles
-- (no INSERT/UPDATE/DELETE policy for anon or authenticated)

-- ══════════════════════════════════════════════════════════════
-- 5. UPDATE staff RLS to support auth.uid() lookup
-- ══════════════════════════════════════════════════════════════

-- Allow anon to read basic staff info (for login lookup)
CREATE POLICY staff_anon_select ON staff
  FOR SELECT TO anon
  USING (true);

COMMIT;
