import express from 'express'
import cors from 'cors'
import { env } from './config/env.js'
import { checkConnection } from './config/db.js'
import { apiRouter } from './routes/index.js'
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js'

const app = express()

app.use(cors({ origin: env.corsOrigin }))
app.use(express.json())

app.use('/api', apiRouter)

app.use(notFoundHandler)
app.use(errorHandler)

app.listen(env.port, async () => {
  console.log(`[server] ShopSmart Analytics API listening on http://localhost:${env.port}/api`)
  console.log(`[server] CORS origin: ${env.corsOrigin} · environment: ${env.nodeEnv}`)
  const db = await checkConnection()
  console.log(
    db.connected
      ? '[server] Database: connected ✓'
      : `[server] Database: DISCONNECTED (${db.code}) — analytics endpoints will return 503 until .env credentials are fixed`,
  )
})
