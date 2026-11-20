import { Router } from 'express'
import { checkConnection } from '../config/db.js'
import { analyticsRouter } from './analytics.routes.js'
import { ordersRouter } from './orders.routes.js'
import { entitiesRouter } from './entities.routes.js'

export const apiRouter = Router()

/** Health check: reports API + database status honestly (never fakes a
 *  connected state). Stays 200 even when the DB is down so monitoring can
 *  distinguish "API alive, DB down" from "API down". */
apiRouter.get('/health', async (req, res) => {
  const db = await checkConnection()
  res.json({
    success: true,
    data: {
      status: db.connected ? 'ok' : 'degraded',
      database: db.connected ? 'connected' : 'disconnected',
      dbErrorCode: db.connected ? null : db.code,
      uptimeSeconds: Math.round(process.uptime()),
    },
  })
})

apiRouter.use('/analytics', analyticsRouter)
apiRouter.use('/orders', ordersRouter)
apiRouter.use('/entities', entitiesRouter)
