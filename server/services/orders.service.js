import { query } from '../config/db.js'

const toNum = (value) => (value == null ? 0 : Number(value))

/** Most recent orders with customer names, computed order totals and the
 *  latest payment status, newest first. */
export async function getRecentOrders(limit = 10) {
  const rows = await query(
    `SELECT
       o.order_id,
       o.order_date,
       o.order_status,
       TRIM(CONCAT(c.first_name, ' ', IFNULL(c.last_name, ''))) AS customer_name,
       (SELECT COALESCE(SUM(oi.quantity * oi.unit_price), 0)
          FROM order_items oi WHERE oi.order_id = o.order_id) AS total,
       (SELECT p.payment_status FROM payments p
          WHERE p.order_id = o.order_id
          ORDER BY p.payment_id DESC LIMIT 1) AS payment_status
     FROM orders o
     LEFT JOIN customers c ON c.customer_id = o.customer_id
     ORDER BY o.order_date DESC, o.order_id DESC
     LIMIT ?`,
    [limit],
  )
  return rows.map((row) => ({
    id: toNum(row.order_id),
    customerName: row.customer_name,
    date: row.order_date,
    amount: toNum(row.total),
    orderStatus: row.order_status,
    paymentStatus: row.payment_status ?? 'Pending',
  }))
}

/** Single order with its items (order detail view). */
export async function getOrderWithItems(orderId) {
  const orderRows = await query(
    `SELECT
       o.order_id, o.order_date, o.order_status,
       TRIM(CONCAT(c.first_name, ' ', IFNULL(c.last_name, ''))) AS customer_name,
       (SELECT COALESCE(SUM(oi.quantity * oi.unit_price), 0)
          FROM order_items oi WHERE oi.order_id = o.order_id) AS total,
       (SELECT p.payment_status FROM payments p
          WHERE p.order_id = o.order_id
          ORDER BY p.payment_id DESC LIMIT 1) AS payment_status
     FROM orders o
     LEFT JOIN customers c ON c.customer_id = o.customer_id
     WHERE o.order_id = ?`,
    [orderId],
  )
  if (orderRows.length === 0) return null

  const items = await query(
    `SELECT
       oi.quantity, oi.unit_price, oi.unit_cost,
       p.product_name, p.sku, c.category_name
     FROM order_items oi
     LEFT JOIN products p ON p.product_id = oi.product_id
     LEFT JOIN categories c ON c.category_id = p.category_id
     WHERE oi.order_id = ?`,
    [orderId],
  )

  const order = orderRows[0]
  return {
    id: toNum(order.order_id),
    customerName: order.customer_name,
    date: order.order_date,
    amount: toNum(order.total),
    orderStatus: order.order_status,
    paymentStatus: order.payment_status ?? 'Pending',
    items: items.map((item) => ({
      name: item.product_name ?? 'Unknown product',
      sku: item.sku ?? '',
      category: item.category_name ?? 'Uncategorised',
      quantity: toNum(item.quantity),
      unitPrice: toNum(item.unit_price),
      unitCost: toNum(item.unit_cost),
    })),
  }
}
