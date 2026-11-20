import { query } from '../config/db.js'

/**
 * Raw entity endpoints for the frontend data layer (AppDataProvider).
 *
 * ⚠️ SCHEMA NOTE: database authentication is still failing (ERROR 1045), so
 * these queries are NOT yet executed-verified. They use `SELECT *` plus
 * defensive mapping on the frontend, which tolerates column-name variance
 * (e.g. cost_price vs cost, joined_at vs created_at) without fabricating
 * values. Validate with SHOW CREATE TABLE once credentials work.
 *
 * The application user is SELECT-only — these endpoints never mutate.
 */

/** All categories (frontend maps to its Category type). */
export async function getAllCategories() {
  return query('SELECT * FROM categories ORDER BY name')
}

/** All products with their category name attached. */
export async function getAllProducts() {
  return query(
    `SELECT p.*, c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     ORDER BY p.name`,
  )
}

/** All customers. */
export async function getAllCustomers() {
  return query('SELECT * FROM customers ORDER BY name')
}

/** All orders with their items nested (small dataset — grouped in JS). */
export async function getAllOrdersWithItems() {
  const orders = await query(
    `SELECT *
     FROM orders
     ORDER BY order_date DESC, id DESC`,
  )
  const items = await query(
    `SELECT oi.*, p.name AS product_name, p.sku AS product_sku,
            c.name AS product_category
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     LEFT JOIN categories c ON c.id = p.category_id`,
  )

  const itemsByOrder = new Map()
  for (const item of items) {
    const key = item.order_id
    if (!itemsByOrder.has(key)) itemsByOrder.set(key, [])
    itemsByOrder.get(key).push(item)
  }

  return orders.map((order) => ({
    ...order,
    items: itemsByOrder.get(order.id) ?? [],
  }))
}
