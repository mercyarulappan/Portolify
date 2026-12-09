import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

let pool = null

/**
 * Initializes the PostgreSQL connection pool when DATABASE_URL is configured.
 * Uses dynamic import('pg') so local JSON-file mode still works without pg installed.
 */
export async function initDatabase() {
  const connectionString = process.env.DATABASE_URL?.trim()
  if (!connectionString) return null
  if (pool) return pool

  let pgModule
  try {
    pgModule = await import('pg')
  } catch {
    throw new Error('DATABASE_URL is set, but the "pg" package is not installed. Run: npm install pg')
  }

  const Pool = pgModule.default?.Pool ?? pgModule.Pool
  const useSsl = process.env.DATABASE_SSL === 'true' || process.env.NODE_ENV === 'production'

  pool = new Pool({
    connectionString,
    ssl: useSsl ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false' } : false,
    max: Number(process.env.DATABASE_POOL_MAX || 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  })

  pool.on('error', (err) => {
    console.error('[db] Unexpected PostgreSQL pool error:', err.message)
  })

  await runMigrations(pool)
  return pool
}

async function runMigrations(activePool) {
  const migrationSql = await readFile(join(__dirname, 'migrations', '001_init.sql'), 'utf8')
  await activePool.query(migrationSql)
}

export function getDbPool() {
  return pool
}

export async function closeDatabase() {
  if (pool) {
    await pool.end()
    pool = null
  }
}
