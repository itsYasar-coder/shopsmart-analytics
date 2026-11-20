import { env } from '../config/env.js'

/** 404 for any unmatched route (mounted after all API routers). */
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} does not exist`,
    },
  })
}

/** Central error handler — every thrown/rejected error ends up here.
 *  Database availability problems become 503 with a clear code; internal
 *  details are logged server-side and never leaked to the client. */
export function errorHandler(error, req, res, _next) {
  const isDatabaseError =
    error.code?.startsWith('ER_') || error.code?.startsWith('ECONN') || error.fatal === true

  const status = isDatabaseError ? 503 : (error.status ?? 500)
  const code = isDatabaseError ? 'DATABASE_UNAVAILABLE' : (error.code ?? 'INTERNAL_ERROR')

  if (status >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl} -> ${code}: ${error.message}`)
  }

  const message =
    status === 500 && env.isProduction
      ? 'Internal server error'
      : isDatabaseError
        ? 'Database is not reachable — verify .env credentials and that MySQL is running'
        : error.message

  res.status(status).json({ success: false, error: { code, message } })
}
