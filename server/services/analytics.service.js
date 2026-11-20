import { query } from '../config/db.js'

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  ANALYTICS SQL LAYER (read-only)
 *
 *  ⚠️ SCHEMA NOTE (validate on first live connection):
 *  Queries are written against the documented schema:
 *    categories(id, name, slug, description, color, soft_color, icon)
 *    products(id, name, sku, category_id, price, cost_price, stock,
 *             status, created_at)
 *    customers(id, name, email, phone, city, joined_at)
 *    orders(id, customer_id, order_date, payment_status, order_status,
 *           channel, shipping_fee, discount, total)
 *    order_items(id, order_id, product_id, quantity, unit_price, unit_cost)
 *    payments(id, order_id, method, amount, status)
 *  `products.cost_price` and `order_items.unit_cost` are confirmed facts
 *  (user-verified). Every other column name must be validated with
 *  SHOW CREATE TABLE once database authentication is fixed — a mismatch
 *  will surface as a SQL error on the first endpoint call.
 *
 *  Business rules (mirror src/lib/analytics.ts in the frontend):
 *   - Revenue orders exclude Cancelled / Returned orders and Refunded
 *     payments (the dashboard footer says "Excludes cancelled & refunded").
 *   - Gross profit = revenue − Σ(quantity × unit_cost) using the
 *     historical unit_cost snapshot captured on each order item.
 *  All SQL is parameterized (`?` placeholders) — no string interpolation.
 * ─────────────────────────────────────────────────────────────────────────
 */

const REVENUE_FILTER =
  "o.order_status NOT IN ('Cancelled', 'Returned') AND o.payment_status <> 'Refunded'"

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
  // `order_date < start + 1 day` keeps the end date inclusive for both
  // DATE and DATETIME columns.
  const sql = ' AND o.order_date >= ? AND o.order_date < DATE_ADD(?, INTERVAL 1 DAY)'
  return { sql, params: [range.start, range.end] }
}

function periodAggregate(range) {
  const { sql, params } = rangeClause(range)
  return query(
    `SELECT
       COALESCE(SUM(o.total), 0) AS revenue,
       COUNT(DISTINCT o.id) AS orders,
       COALESCE(SUM(oi.quantity), 0) AS units,
       COALESCE(SUM(oi.quantity * oi.unit_cost), 0) AS cost
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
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
 *  growth — the exact shape the dashboard StatCards need. */
export async function getKpiSummary(range) {
  const current = shapePeriod((await periodAggregate(range))[0])
  const previous = shapePeriod((await periodAggregate({ start: range.previous?.start, end: range.previous?.end }))[0])

  const [productsRow, customersRow] = await Promise.all([
    query('SELECT COUNT(*) AS count FROM products'),
    query('SELECT COUNT(*) AS count FROM customers'),
  ])

  return {
    range: { preset: undefined, start: range.start, end: range.end, label: range.label },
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
       COALESCE(SUM(o.total), 0) AS revenue,
       COALESCE(SUM(oi.quantity * oi.unit_cost), 0) AS cost,
       COALESCE(SUM(oi.quantity), 0) AS units,
       COUNT(DISTINCT o.id) AS orders
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE ${REVENUE_FILTER}${sql}
     GROUP BY month, label
     ORDER BY month`,
    params,
  )
  return rows.map((row) => ({
    month: row.month,
    label: row.label,
    revenue: toNum(row.revenue),
    profit: toNum(row.revenue) - toNum(row.cost),
    orders: toNum(row.orders),
    units: toNum(row.units),
  }))
}

/** Best-selling products by revenue (profit uses the historical unit_cost). */
export async function getTopProducts(range, limit = 6) {
  const { sql, params } = rangeClause(range)
  const rows = await query(
    `SELECT
       p.id, p.name, p.sku, COALESCE(c.name, 'Uncategorised') AS category,
       SUM(oi.quantity) AS units,
       SUM(oi.quantity * oi.unit_price) AS revenue,
       SUM(oi.quantity * (oi.unit_price - oi.unit_cost)) AS profit
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     JOIN products p ON p.id = oi.product_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${REVENUE_FILTER}${sql}
     GROUP BY p.id, p.name, p.sku, c.name
     ORDER BY revenue DESC
     LIMIT ?`,
    [...params, limit],
  )
  return rows.map((row) => ({
    id: row.id,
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
       c.id, c.name, c.color,
       SUM(oi.quantity * oi.unit_price) AS revenue,
       SUM(oi.quantity * (oi.unit_price - oi.unit_cost)) AS profit,
       SUM(oi.quantity) AS units,
       COUNT(DISTINCT o.id) AS orders
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     JOIN products p ON p.id = oi.product_id
     JOIN categories c ON c.id = p.category_id
     WHERE ${REVENUE_FILTER}${sql}
     GROUP BY c.id, c.name, c.color
     ORDER BY revenue DESC`,
    params,
  )
  const totalRevenue = rows.reduce((sum, row) => sum + toNum(row.revenue), 0)
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    color: row.color,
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
    `SELECT p.method AS method, COUNT(*) AS count, SUM(p.amount) AS amount
     FROM payments p
     JOIN orders o ON o.id = p.order_id
     WHERE ${REVENUE_FILTER}${sql}
     GROUP BY p.method
     ORDER BY amount DESC`,
    params,
  )
  const statuses = await query(
    `SELECT p.status AS status, COUNT(*) AS count
     FROM payments p
     JOIN orders o ON o.id = p.order_id
     WHERE ${REVENUE_FILTER}${sql}
     GROUP BY p.status
     ORDER BY count DESC`,
    params,
  )
  return {
    methods: methods.map((row) => ({ method: row.method, count: toNum(row.count), amount: toNum(row.amount) })),
    statuses: statuses.map((row) => ({ status: row.status, count: toNum(row.count) })),
  }
}

/** Customer analytics: totals, new customers in range, top spenders. */
export async function getCustomerAnalytics(range, limit = 5) {
  const { sql, params } = rangeClause(range)
  const totalRows = await query('SELECT COUNT(*) AS count FROM customers')
  const newRows = range.start
    ? await query('SELECT COUNT(*) AS count FROM customers WHERE joined_at >= ?', [range.start])
    : [{ count: 0 }]
  const topRows = await query(
    `SELECT c.id, c.name, c.city,
       COUNT(DISTINCT o.id) AS orders,
       SUM(o.total) AS spend
     FROM customers c
     JOIN orders o ON o.customer_id = c.id
     WHERE ${REVENUE_FILTER}${sql}
     GROUP BY c.id, c.name, c.city
     ORDER BY spend DESC
     LIMIT ?`,
    params,
  )
  return {
    total: toNum(totalRows[0]?.count),
    newInRange: toNum(newRows[0]?.count),
    topCustomers: topRows.map((row) => ({
      id: row.id,
      name: row.name,
      city: row.city,
      orders: toNum(row.orders),
      spend: toNum(row.spend),
    })),
  }
}
