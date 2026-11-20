import { Router } from 'express'
import {
  getAllCategories,
  getAllProducts,
  getAllCustomers,
  getAllOrdersWithItems,
} from '../services/entities.service.js'

export const entitiesRouter = Router()

// Raw entity feeds for the frontend data layer (SELECT-only).
entitiesRouter.get('/categories', getAllCategories)
entitiesRouter.get('/products', getAllProducts)
entitiesRouter.get('/customers', getAllCustomers)
entitiesRouter.get('/orders', getAllOrdersWithItems)
