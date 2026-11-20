import { getRecentOrders, getOrderWithItems } from '../services/orders.service.js'

export async function listOrders(req, res) {
  const limit = Math.min(Number(req.query.limit) || 10, 100)
  res.json({ success: true, data: await getRecentOrders(limit) })
}

export async function getOrder(req, res) {
  const order = await getOrderWithItems(req.params.id)
  if (!order) {
    res.status(404).json({
      success: false,
      error: { code: 'ORDER_NOT_FOUND', message: `Order ${req.params.id} does not exist` },
    })
    return
  }
  res.json({ success: true, data: order })
}
