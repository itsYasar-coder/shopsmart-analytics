import {
  resolveRange,
  getKpiSummary as fetchKpiSummary,
  getSalesByMonth as fetchSalesByMonth,
  getTopProducts as fetchTopProducts,
  getCategoryPerformance as fetchCategoryPerformance,
  getOrderStatusDistribution as fetchOrderStatusDistribution,
  getPaymentDistributions as fetchPaymentDistributions,
  getCustomerAnalytics as fetchCustomerAnalytics,
} from '../services/analytics.service.js'

/** Whitelisted range presets; anything else is rejected with 400. */
const VALID_PRESETS = new Set(['7d', '30d', '90d', '12m', 'ytd', 'all'])

function rangeFromQuery(query) {
  if (query.preset && !VALID_PRESETS.has(query.preset)) {
    throw Object.assign(
      new Error(`Invalid preset "${query.preset}". Use 7d, 30d, 90d, 12m, ytd or all.`),
      { status: 400, code: 'INVALID_PRESET' },
    )
  }
  return resolveRange(query.preset ?? '30d')
}

export async function getSummary(req, res) {
  const range = rangeFromQuery(req.query)
  res.json({ success: true, data: await fetchKpiSummary(range) })
}

export async function getMonthlySales(req, res) {
  const range = rangeFromQuery(req.query)
  res.json({ success: true, data: await fetchSalesByMonth(range) })
}

export async function getTopProducts(req, res) {
  const range = rangeFromQuery(req.query)
  const limit = Math.min(Number(req.query.limit) || 6, 25)
  res.json({ success: true, data: await fetchTopProducts(range, limit) })
}

export async function getCategorySales(req, res) {
  const range = rangeFromQuery(req.query)
  res.json({ success: true, data: await fetchCategoryPerformance(range) })
}

export async function getOrderStatus(req, res) {
  const range = rangeFromQuery(req.query)
  res.json({ success: true, data: await fetchOrderStatusDistribution(range) })
}

export async function getPayments(req, res) {
  const range = rangeFromQuery(req.query)
  res.json({ success: true, data: await fetchPaymentDistributions(range) })
}

export async function getCustomers(req, res) {
  const range = rangeFromQuery(req.query)
  const limit = Math.min(Number(req.query.limit) || 5, 25)
  res.json({ success: true, data: await fetchCustomerAnalytics(range, limit) })
}
