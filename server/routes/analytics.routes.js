import { Router } from 'express'
import {
  getSummary,
  getMonthlySales,
  getTopProducts,
  getCategorySales,
  getOrderStatus,
  getPayments,
  getCustomers,
} from '../controllers/analytics.controller.js'

export const analyticsRouter = Router()

// Read-only analytics endpoints (all accept ?preset=7d|30d|90d|12m|ytd|all)
analyticsRouter.get('/summary', getSummary)
analyticsRouter.get('/sales-by-month', getMonthlySales)
analyticsRouter.get('/top-products', getTopProducts)
analyticsRouter.get('/category-sales', getCategorySales)
analyticsRouter.get('/order-status', getOrderStatus)
analyticsRouter.get('/payments', getPayments)
analyticsRouter.get('/customers', getCustomers)
