import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// The backend shares the project-root .env (gitignored) with the frontend:
// DB credentials for the server, VITE_* variables for Vite (Vite only ever
// exposes VITE_* keys, so secrets here never reach the browser bundle).
const here = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(here, '../../.env') })

const required = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME']
const missing = required.filter((key) => !process.env[key])

if (missing.length > 0) {
  console.error(`[env] Missing required environment variables: ${missing.join(', ')}`)
  console.error('[env] Copy .env.example to .env at the project root and fill in the values.')
  process.exit(1)
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  },
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
}
