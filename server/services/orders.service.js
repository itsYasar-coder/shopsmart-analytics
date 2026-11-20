import { query } from '../config/db.js'

const toNum = (value) => (value == null ? 0 : Number(value))

/** Most recent orders with customer names, newest first.
 *  Payment method lives in the payments table; the dashboard shows the
 *  order's payment_status, which is captured directly on orders. */
export async function getRecentOrders(limit = 10) {
  const rows = await query(
    `SELECT
       o.id, o.order_date, o.total,
       o.order_status, o.payment_status, o.channel,
       COALESCE(c.name, 'Guest customer') AS customer_name
     FROM orders o
     LEFT JOIN customers c ON c.id = o.customer_id
     ORDER BY o.order_date DESC, o.id DESC
     LIMIT ?`,
    [limit],
  )
  return rows.map((row) => ({
    id: row.id,
    customerName: row.customer_name,
    date: row.order_date,
    amount: toNum(row.total),
    orderStatus: row.order_status,
    paymentStatus: row.payment_status,
    channel: row.channel,
  }))
}

/** Single order with its items (for order-detail views later in Phase 3). */
export async function getOrderWithItems(orderId) {
  const orderRows = await query(
    `SELECT o.id, o.order_date, o.total, o.order_status, o.payment_status,
            o.channel, o.shipping_fee, o.discount,
            COALESCE(c.name, 'Guest customer') AS customer_name
     FROM orders o
     LEFT JOIN customers c ON c.id = o.customer_id
     WHERE o.id = ?`,
    [orderId],
  )
  if (orderRows.length === 0) return null

  const items = await query(
    `SELECT oi.quantity, oi.unit_price, oi.unit_cost,
            p.name, p.sku, COALESCE(c2.name, 'Uncategorised') AS category
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     LEFT JOIN categories c2 ON c2.id = p.category_id
     WHERE oi.order_id = ?`,
    [orderId],
  )

  const order = orderRows[0]
  return {
    id: order.id,
    customerName: order.customer_name,
    date: order.order_date,
    amount: toNum(order.total),
    orderStatus: order.order_status,
    paymentStatus: order.payment_status,
    channel: order.channel,
    shippingFee: toNum(order.shipping_fee),
    discount: toNum(order.discount),
    items: items.map((item) => ({
      name: item.name,
      sku: item.sku,
      category: item.category,
      quantity: toNum(item.quantity),
      unitPrice: toNum(item.unit_price),
      unitCost: toNum(item.unit_cost),
    })),
  }
}
