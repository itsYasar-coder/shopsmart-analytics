import { query } from '../config/db.js'

/**
 * Raw entity feeds for the frontend data layer (AppDataProvider maps the
 * rows to its TypeScript types). Schema verified via SHOW CREATE TABLE on
 * 2026-11-21. The application user is SELECT-only — never mutates data.
 */

/** All categories. */
export async function getAllCategories() {
  return query(
    'SELECT category_id, category_name, description, created_at FROM categories ORDER BY category_id',
  )
}

/** All products with their category name attached. */
export async function getAllProducts() {
  return query(
    `SELECT
       p.product_id, p.product_name, p.sku, p.description,
       p.price, p.cost_price, p.stock_quantity,
       p.created_at, c.category_name
     FROM products p
     LEFT JOIN categories c ON c.category_id = p.category_id
     ORDER BY p.product_name`,
  )
}

/** All customers (name is assembled from first/last in the frontend mapper). */
export async function getAllCustomers() {
  return query(
    `SELECT customer_id, first_name, last_name, email, phone, city, state, created_at
     FROM customers
     ORDER BY customer_id`,
  )
}

/** All orders with their items nested (small dataset — grouped in JS) and
 *  the latest payment status per order. */
export async function getAllOrdersWithItems() {
  const orders = await query(
    `SELECT
       o.order_id, o.customer_id, o.order_date, o.order_status,
       (SELECT p.payment_status FROM payments p
          WHERE p.order_id = o.order_id
          ORDER BY p.payment_id DESC LIMIT 1) AS payment_status
     FROM orders o
     ORDER BY o.order_date DESC, o.order_id DESC`,
  )
  const items = await query(
    `SELECT
       oi.order_id, oi.product_id, oi.quantity, oi.unit_price, oi.unit_cost,
       p.product_name, p.sku, c.category_name
     FROM order_items oi
     LEFT JOIN products p ON p.product_id = oi.product_id
     LEFT JOIN categories c ON c.category_id = p.category_id`,
  )

  const itemsByOrder = new Map()
  for (const item of items) {
    if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, [])
    itemsByOrder.get(item.order_id).push(item)
  }

  return orders.map((order) => ({
    ...order,
    items: itemsByOrder.get(order.order_id) ?? [],
  }))
}
