import { query } from '../config/db.js'

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  ANALYTICS SQL LAYER (read-only)
 *
 *  Schema verified via SHOW CREATE TABLE on 2026-11-21:
 *    categories(category_id PK, category_name UNIQUE, description, created_at)
 *    products(product_id PK, category_id FK, product_name, sku UNIQUE,
 *             description, price, cost_price, stock_quantity,
 *             created_at, updated_at)
 *    customers(customer_id PK, first_name, last_name, email UNIQUE, phone,
 *              city, state, created_at)
 *    orders(order_id PK, customer_id FK, order_date DATETIME, order_status,
 *           created_at) — status CHECK: Pending/Processing/Shipped/Delivered/
 *           Cancelled/Returned
 *    order_items(item_id PK, order_id FK, product_id FK, quantity,
 *                unit_price, unit_cost, created_at)
 *    payments(payment_id PK, order_id FK, payment_method, payment_status,
 *             amount, transaction_reference, payment_date, created_at)
 *           — method CHECK: UPI/Credit Card/Debit Card/Net Banking/Cash on
 *             Delivery; status CHECK: Pending/Successful/Failed/Refunded
 *
 *  Business rule — mirrors src/lib/analytics.ts isRevenueOrder:
 *   revenue orders exclude order_status Cancelled/Returned and payments
 *   with payment_status Failed/Refunded.
 *  Gross profit = Σ(quantity × (unit_price − unit_cost)) — historical unit
 *  costs captured per order item (never current product costs).
 *  Every value is parameterized — user input never enters SQL text.
 * ─────────────────────────────────────────────────────────────────────────
 */

const REVENUE_FILTER =
  "o.order_status NOT IN ('Cancelled', 'Returned') AND o.order_id NOT IN (SELECT order_id FROM payments WHERE payment_status IN ('Failed', 'Refunded'))"

const toNum = (value) => (value == null ? 0 : Number(value))

/** Convert a preset query param to a concrete date window.
 *  Returns { start, end } as 'YYYY-MM-DD' strings (null bounds = unbounded). */
export function resolveRange(preset = '30d') {
  const today = new Date()
  const end = today.toISOString().slice(0, 10)

  if (preset === 'all') return { start: null, end: null, label: 'All time' }
  if (preset === 'ytd')
    return { start: `${today.getFullYear()}-01-01`, end, label: 'Year to date' }

  const days = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 }[preset]
  if (!days) throw Object.assign(new Error(`Invalid range preset: ${preset}`), { status: 400 })

  const start = new Date(today)
  start.setDate(start.getDate() - days + 1)
  return {
    start: start.toISOString().slice(0, 10),
    end,
    label: `${start.toISOString().slice(0, 10)} – ${end}`,
    previous: (() => {
      const prevStart = new Date(start)
      prevStart.setDate(prevStart.getDate() - days)
      const prevEnd = new Date(start)
      prevEnd.setDate(prevEnd.getDate() - 1)
      return { start: prevStart.toISOString().slice(0, 10), end: prevEnd.toISOString().slice(0, 10) }
    })(),
  }
}

function rangeClause(range) {
  if (!range.start) return { sql: '', params: [] }
  // `order_date < start of next day` keeps the end date inclusive for
  // DATETIME columns.
  const sql = ' AND o.order_date >= ? AND o.order_date < DATE_ADD(?, INTERVAL 1 DAY)'
  return { sql, params: [range.start, range.end] }
}

function periodAggregate(range) {
  const { sql, params } = rangeClause(range)
  return query(
    `SELECT
       COUNT(DISTINCT o.order_id) AS orders,
       COALESCE(SUM(oi.quantity), 0) AS units,
       COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS revenue,
       COALESCE(SUM(oi.quantity * oi.unit_cost), 0) AS cost
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.order_id
     WHERE ${REVENUE_FILTER}${sql}`,
    params,
  )
}

function shapePeriod(row) {
  const revenue = toNum(row?.revenue)
  const orders = toNum(row?.orders)
  const units = toNum(row?.units)
  const cost = toNum(row?.cost)
  const profit = revenue - cost
  return {
    revenue,
    orders,
    units,
    profit,
    profitMargin: revenue > 0 ? Number(((profit / revenue) * 100).toFixed(2)) : 0,
    averageOrderValue: orders > 0 ? Number((revenue / orders).toFixed(2)) : 0,
  }
}

function growth(current, previous) {
  return previous > 0
    ? Number((((current - previous) / previous) * 100).toFixed(2))
    : current > 0
      ? 100
      : 0
}

/** KPI summary for a preset range: current period, previous period and
 *  growth — the shape the dashboard StatCards need. */
export async function getKpiSummary(range) {
  const current = shapePeriod((await periodAggregate(range))[0])
  const previous = shapePeriod(
    (await periodAggregate({ start: range.previous?.start, end: range.previous?.end }))[0],
  )

  const [productsRow, customersRow] = await Promise.all([
    query('SELECT COUNT(*) AS count FROM products'),
    query('SELECT COUNT(*) AS count FROM customers'),
  ])

  return {
    range: { start: range.start, end: range.end, label: range.label },
    current,
    previous,
    growth: {
      revenue: growth(current.revenue, previous.revenue),
      orders: growth(current.orders, previous.orders),
      units: growth(current.units, previous.units),
      profit: growth(current.profit, previous.profit),
      averageOrderValue: growth(current.averageOrderValue, previous.averageOrderValue),
    },
    totals: {
      products: toNum(productsRow[0]?.count),
      customers: toNum(customersRow[0]?.count),
    },
  }
}

/** Revenue / profit / orders aggregated per month inside the range. */
export async function getSalesByMonth(range) {
  const { sql, params } = rangeClause(range)
  const rows = await query(
    `SELECT
       DATE_FORMAT(o.order_date, '%Y-%m') AS month,
       DATE_FORMAT(o.order_date, '%b %Y') AS label,
       SUM(oi.quantity * oi.unit_price) AS revenue,
       SUM(oi.quantity * (oi.unit_price - oi.unit_cost)) AS profit,
       COUNT(DISTINCT o.order_id) AS orders,
       SUM(oi.quantity) AS units
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.order_id
     WHERE ${REVENUE_FILTER}${sql}
     GROUP BY month, label
     ORDER BY month`,
    params,
  )
  return rows.map((row) => ({
    month: row.month,
    label: row.label,
    revenue: toNum(row.revenue),
    profit: toNum(row.profit),
    orders: toNum(row.orders),
    units: toNum(row.units),
  }))
}

/** Best-selling products by revenue (profit uses historical unit_cost). */
export async function getTopProducts(range, limit = 6) {
  const { sql, params } = rangeClause(range)
  const rows = await query(
    `SELECT
       p.product_id AS id,
       p.product_name AS name,
       p.sku,
       c.category_name AS category,
       SUM(oi.quantity) AS units,
       SUM(oi.quantity * oi.unit_price) AS revenue,
       SUM(oi.quantity * (oi.unit_price - oi.unit_cost)) AS profit
     FROM order_items oi
     JOIN orders o ON o.order_id = oi.order_id
     JOIN products p ON p.product_id = oi.product_id
     JOIN categories c ON c.category_id = p.category_id
     WHERE ${REVENUE_FILTER}${sql}
     GROUP BY p.product_id, p.product_name, p.sku, c.category_name
     ORDER BY revenue DESC
     LIMIT ?`,
    [...params, limit],
  )
  return rows.map((row) => ({
    id: toNum(row.id),
    name: row.name,
    sku: row.sku,
    category: row.category,
    units: toNum(row.units),
    revenue: toNum(row.revenue),
    profit: toNum(row.profit),
  }))
}

/** Revenue / profit / units per category, with revenue share. */
export async function getCategoryPerformance(range) {
  const { sql, params } = rangeClause(range)
  const rows = await query(
    `SELECT
       c.category_id AS id,
       c.category_name AS name,
       SUM(oi.quantity * oi.unit_price) AS revenue,
       SUM(oi.quantity * (oi.unit_price - oi.unit_cost)) AS profit,
       SUM(oi.quantity) AS units,
       COUNT(DISTINCT o.order_id) AS orders
     FROM order_items oi
     JOIN orders o ON o.order_id = oi.order_id
     JOIN products p ON p.product_id = oi.product_id
     JOIN categories c ON c.category_id = p.category_id
     WHERE ${REVENUE_FILTER}${sql}
     GROUP BY c.category_id, c.category_name
     ORDER BY revenue DESC`,
    params,
  )
  const totalRevenue = rows.reduce((sum, row) => sum + toNum(row.revenue), 0)
  return rows.map((row) => ({
    id: toNum(row.id),
    name: row.name,
    revenue: toNum(row.revenue),
    profit: toNum(row.profit),
    units: toNum(row.units),
    orders: toNum(row.orders),
    share: totalRevenue > 0 ? Number(((toNum(row.revenue) / totalRevenue) * 100).toFixed(2)) : 0,
  }))
}

/** Order status distribution (all statuses, inside the range). */
export async function getOrderStatusDistribution(range) {
  const { sql, params } = rangeClause(range)
  const rows = await query(
    `SELECT o.order_status AS status, COUNT(*) AS count
     FROM orders o
     WHERE 1 = 1${sql}
     GROUP BY o.order_status
     ORDER BY count DESC`,
    params,
  )
  return rows.map((row) => ({ status: row.status, count: toNum(row.count) }))
}

/** Payment method and payment status distributions (revenue orders). */
export async function getPaymentDistributions(range) {
  const { sql, params } = rangeClause(range)
  const methods = await query(
    `SELECT p.payment_method AS method, COUNT(*) AS count, SUM(p.amount) AS amount
     FROM payments p
     JOIN orders o ON o.order_id = p.order_id
     WHERE ${REVENUE_FILTER}${sql}
     GROUP BY p.payment_method
     ORDER BY amount DESC`,
    params,
  )
  const statuses = await query(
    `SELECT p.payment_status AS status, COUNT(*) AS count
     FROM payments p
     JOIN orders o ON o.order_id = p.order_id
     WHERE ${REVENUE_FILTER}${sql}
     GROUP BY p.payment_status
     ORDER BY count DESC`,
    params,
  )
  return {
    methods: methods.map((row) => ({
      method: row.method,
      count: toNum(row.count),
      amount: toNum(row.amount),
    })),
    statuses: statuses.map((row) => ({ status: row.status, count: toNum(row.count) })),
  }
}

/** Customer analytics: totals, new customers in range, top spenders. */
export async function getCustomerAnalytics(range, limit = 5) {
  const { sql, params } = rangeClause(range)
  const totalRows = await query('SELECT COUNT(*) AS count FROM customers')
  const newRows = range.start
    ? await query('SELECT COUNT(*) AS count FROM customers WHERE created_at >= ?', [range.start])
    : [{ count: 0 }]
  const topRows = await query(
    `SELECT
       c.customer_id AS id,
       TRIM(CONCAT(c.first_name, ' ', IFNULL(c.last_name, ''))) AS name,
       c.city,
       COUNT(DISTINCT o.order_id) AS orders,
       SUM(oi.quantity * oi.unit_price) AS spend
     FROM customers c
     JOIN orders o ON o.customer_id = c.customer_id
     JOIN order_items oi ON oi.order_id = o.order_id
     WHERE ${REVENUE_FILTER}${sql}
     GROUP BY c.customer_id, c.first_name, c.last_name, c.city
     ORDER BY spend DESC
     LIMIT ?`,
    [...params, limit],
  )
  return {
    total: toNum(totalRows[0]?.count),
    newInRange: toNum(newRows[0]?.count),
    topCustomers: topRows.map((row) => ({
      id: toNum(row.id),
      name: row.name,
      city: row.city,
      orders: toNum(row.orders),
      spend: toNum(row.spend),
    })),
  }
}
