import {
  getAllCategories,
  getAllProducts,
  getAllCustomers,
  getAllOrdersWithItems,
} from '../services/entities.service.js'

/** Thin controller layer: services return rows, controllers send the
 *  response. (Mounting service functions directly as handlers would leave
 *  successful responses unsent — the earlier hang.) */
export async function listCategories(req, res) {
  res.json({ success: true, data: await getAllCategories() })
}

export async function listProducts(req, res) {
  res.json({ success: true, data: await getAllProducts() })
}

export async function listCustomers(req, res) {
  res.json({ success: true, data: await getAllCustomers() })
}

export async function listOrders(req, res) {
  res.json({ success: true, data: await getAllOrdersWithItems() })
}
