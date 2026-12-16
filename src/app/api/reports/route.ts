import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "reports");
  if (isResponse(auth)) return auth;
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  let dateFilter = "";
  const params: unknown[] = [];
  let paramIdx = 1;
  if (from) {
    dateFilter += ` AND o.date_time >= $${paramIdx}`;
    params.push(from);
    paramIdx++;
  }
  if (to) {
    dateFilter += ` AND o.date_time <= $${paramIdx}`;
    params.push(to);
    paramIdx++;
  }

  // INNER JOIN + aggregation: summary stats
  const summary = await queryOne<Record<string, number>>(
    `SELECT
       COALESCE(SUM(total), 0) AS total_revenue,
       COUNT(*)::int AS total_orders,
       CASE WHEN COUNT(*) > 0 THEN SUM(total) / COUNT(*) ELSE 0 END AS average_order_value,
       COALESCE(MIN(total), 0) AS min_order_value,
       COALESCE(MAX(total), 0) AS max_order_value
     FROM orders o
     WHERE 1=1 ${dateFilter}`,
    params,
  );

  // INNER JOIN: top products by revenue (order_items JOIN orders JOIN products)
  const topProducts = await query(
    `SELECT oi.name,
            oi.product_id,
            p.sku AS product_sku,
            p.image AS product_image,
            SUM(oi.quantity)::int AS quantity,
            SUM(oi.price * oi.quantity) AS revenue,
            AVG(oi.price) AS avg_price
     FROM order_items oi
     INNER JOIN orders o ON oi.order_id = o.id
     LEFT JOIN products p ON oi.product_id = p.id
     WHERE 1=1 ${dateFilter}
     GROUP BY oi.name, oi.product_id, p.sku, p.image
     ORDER BY revenue DESC
     LIMIT 10`,
    params,
  );

  // INNER JOIN + GROUP BY: sales by category with category icon
  const salesByCategory = await query(
    `SELECT oi.category AS category,
            c.icon AS category_icon,
            SUM(oi.price * oi.quantity) AS revenue,
            COUNT(DISTINCT o.id)::int AS order_count,
            SUM(oi.quantity)::int AS items_sold
     FROM order_items oi
     INNER JOIN orders o ON oi.order_id = o.id
     LEFT JOIN categories c ON oi.category = c.name
     WHERE 1=1 ${dateFilter}
     GROUP BY oi.category, c.icon
     ORDER BY revenue DESC`,
    params,
  );

  // GROUP BY: sales by payment method
  const salesByPaymentMethod = await query(
    `SELECT payment_method AS method, COUNT(*)::int AS count, SUM(total) AS total
     FROM orders o
     WHERE 1=1 ${dateFilter}
     GROUP BY payment_method`,
    params,
  );

  // GROUP BY + date cast: daily sales
  const dailySales = await query(
    `SELECT date_time::date AS date, SUM(total) AS total, COUNT(*)::int AS count
     FROM orders o
     WHERE 1=1 ${dateFilter}
     GROUP BY date_time::date
     ORDER BY date DESC
     LIMIT 30`,
    params,
  );

  // LEFT JOIN: low-stock products (products that may not have categories)
  const lowStock = await query(
    `SELECT p.id, p.name, p.sku, p.stock, p.min_stock, p.category,
            c.icon AS category_icon
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.stock <= p.min_stock AND p.status = 'active'
     ORDER BY p.stock ASC
     LIMIT 20`,
  );

  // LEFT JOIN + aggregation: top customers by spend
  const topCustomers = await query(
    `SELECT c.id, c.name, c.email,
            COUNT(o.id)::int AS order_count,
            COALESCE(SUM(o.total), 0) AS total_spent,
            MAX(o.date_time) AS last_order
     FROM customers c
     LEFT JOIN orders o ON c.id = o.customer_id
     GROUP BY c.id
     ORDER BY total_spent DESC
     LIMIT 10`,
  );

  // INNER JOIN: staff performance (shifts with order counts)
  const staffPerformance = await query(
    `SELECT s.id AS staff_id, s.name AS staff_name, s.role,
            COUNT(sh.id)::int AS shift_count,
            COALESCE(SUM(sh.total_sales), 0) AS total_sales,
            COALESCE(SUM(sh.total_orders), 0)::int AS total_orders
     FROM staff s
     INNER JOIN shifts sh ON s.id = sh.staff_id
     GROUP BY s.id, s.name, s.role
     ORDER BY total_sales DESC`,
  );

  // RIGHT JOIN: categories including those with zero products
  const categoryInventory = await query(
    `SELECT c.id AS category_id, c.name AS category_name, c.icon,
            COUNT(p.id)::int AS product_count,
            COALESCE(SUM(p.stock), 0)::int AS total_stock,
            COALESCE(AVG(p.price), 0) AS avg_price
     FROM products p
     RIGHT JOIN categories c ON p.category_id = c.id AND p.status = 'active'
     GROUP BY c.id, c.name, c.icon
     ORDER BY product_count DESC`,
  );

  // FULL OUTER JOIN: products vs order_items — find products never sold and orphan items
  const productSalesOverview = await query(
    `SELECT COALESCE(p.name, oi_agg.product_name) AS product_name,
            p.id AS product_id,
            p.stock AS current_stock,
            p.price AS current_price,
            COALESCE(oi_agg.times_sold, 0)::int AS times_sold,
            COALESCE(oi_agg.total_revenue, 0) AS total_revenue
     FROM products p
     FULL OUTER JOIN (
       SELECT product_id, name AS product_name,
              SUM(quantity)::int AS times_sold,
              SUM(price * quantity) AS total_revenue
       FROM order_items
       GROUP BY product_id, name
     ) oi_agg ON p.id = oi_agg.product_id
     ORDER BY total_revenue DESC
     LIMIT 50`,
  );

  return jsonOk({
    ...summary,
    topProducts,
    salesByCategory,
    salesByPaymentMethod,
    dailySales,
    lowStock,
    topCustomers,
    staffPerformance,
    categoryInventory,
    productSalesOverview,
  });
}
