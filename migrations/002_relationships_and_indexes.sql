-- PostgreSQL Migration: 002_relationships_and_indexes
-- Adds missing foreign keys, indexes, and the category_id column for proper relationships

BEGIN;

-- ══════════════════════════════════════════════════════════════
-- 1. ADD category_id TO products (proper FK to categories)
-- ══════════════════════════════════════════════════════════════

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS category_id INTEGER;

-- Backfill category_id from existing category name matches
UPDATE products p
SET category_id = c.id
FROM categories c
WHERE p.category = c.name
  AND p.category_id IS NULL;

-- Add FK constraint (nullable — products with unknown categories keep NULL)
ALTER TABLE products
  ADD CONSTRAINT fk_products_category
  FOREIGN KEY (category_id) REFERENCES categories(id)
  ON DELETE SET NULL;

-- ══════════════════════════════════════════════════════════════
-- 2. ADD missing FK on order_items.product_id → products
-- ══════════════════════════════════════════════════════════════

ALTER TABLE order_items
  ADD CONSTRAINT fk_order_items_product
  FOREIGN KEY (product_id) REFERENCES products(id)
  ON DELETE RESTRICT;

-- ══════════════════════════════════════════════════════════════
-- 3. ADD missing FK on kitchen_order_items.product_id → products
-- ══════════════════════════════════════════════════════════════

ALTER TABLE kitchen_order_items
  ADD CONSTRAINT fk_kitchen_order_items_product
  FOREIGN KEY (product_id) REFERENCES products(id)
  ON DELETE RESTRICT;

-- ══════════════════════════════════════════════════════════════
-- 4. ADD missing FK on restaurant_tables.order_id → orders
-- ══════════════════════════════════════════════════════════════

ALTER TABLE restaurant_tables
  ADD CONSTRAINT fk_restaurant_tables_order
  FOREIGN KEY (order_id) REFERENCES orders(id)
  ON DELETE SET NULL;

-- ══════════════════════════════════════════════════════════════
-- 5. ADD missing FK on kitchen_orders.order_id → orders
-- ══════════════════════════════════════════════════════════════

ALTER TABLE kitchen_orders
  ADD CONSTRAINT fk_kitchen_orders_order
  FOREIGN KEY (order_id) REFERENCES orders(id)
  ON DELETE SET NULL;

-- ══════════════════════════════════════════════════════════════
-- 6. INDEXES for frequently queried columns
-- ══════════════════════════════════════════════════════════════

-- Products
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);

-- Orders
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_date_time ON orders(date_time);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_invoice_number ON orders(invoice_number);

-- Order Items
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);

-- Payments
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments(order_id);

-- Stock Transactions
CREATE INDEX IF NOT EXISTS idx_stock_transactions_product_id ON stock_transactions(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_transactions_order_id ON stock_transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_stock_transactions_type ON stock_transactions(type);

-- Kitchen Orders
CREATE INDEX IF NOT EXISTS idx_kitchen_orders_order_id ON kitchen_orders(order_id);
CREATE INDEX IF NOT EXISTS idx_kitchen_orders_table_id ON kitchen_orders(table_id);
CREATE INDEX IF NOT EXISTS idx_kitchen_orders_status ON kitchen_orders(status);

-- Kitchen Order Items
CREATE INDEX IF NOT EXISTS idx_kitchen_order_items_kitchen_order_id ON kitchen_order_items(kitchen_order_id);
CREATE INDEX IF NOT EXISTS idx_kitchen_order_items_product_id ON kitchen_order_items(product_id);

-- Shifts
CREATE INDEX IF NOT EXISTS idx_shifts_staff_id ON shifts(staff_id);
CREATE INDEX IF NOT EXISTS idx_shifts_status ON shifts(status);

-- Restaurant Tables
CREATE INDEX IF NOT EXISTS idx_restaurant_tables_status ON restaurant_tables(status);
CREATE INDEX IF NOT EXISTS idx_restaurant_tables_order_id ON restaurant_tables(order_id);

-- Customers
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);

COMMIT;
