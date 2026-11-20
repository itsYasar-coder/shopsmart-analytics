import mysql from 'mysql2/promise'
import { env } from './env.js'

/**
 * Connection pool — connections are reused across requests instead of a
 * fresh TCP + auth handshake per request (viva: pooling, concurrency).
 * dateStrings: DATE/DATETIME columns are returned as 'YYYY-MM-DD' strings,
 * which avoids timezone drift between MySQL and JavaScript.
 */
export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  connectionLimit: 10,
  dateStrings: true,
})

/** Parameterized query helper. SQL always uses `?` placeholders — never
 *  string interpolation — so user input cannot inject SQL. */
export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params)
  return rows
}

/** Lightweight connectivity probe used by GET /api/health. */
export async function checkConnection() {
  try {
    await pool.query('SELECT 1')
    return { connected: true }
  } catch (error) {
    return { connected: false, code: error.code ?? 'UNKNOWN', message: error.message }
  }
}
