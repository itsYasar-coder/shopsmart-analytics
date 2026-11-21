import { Router } from 'express'
import {
  listCategories,
  listProducts,
  listCustomers,
  listOrders,
} from '../controllers/entities.controller.js'

export const entitiesRouter = Router()

// Raw entity feeds for the frontend data layer (SELECT-only).
entitiesRouter.get('/categories', listCategories)
entitiesRouter.get('/products', listProducts)
entitiesRouter.get('/customers', listCustomers)
entitiesRouter.get('/orders', listOrders)
