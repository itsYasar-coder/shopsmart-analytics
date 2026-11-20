import { Router } from 'express'
import { listOrders, getOrder } from '../controllers/orders.controller.js'

export const ordersRouter = Router()

ordersRouter.get('/', listOrders)
ordersRouter.get('/:id', getOrder)
