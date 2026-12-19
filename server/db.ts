import './env'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

/**
 * Reuse one Prisma client across Vite HMR reloads, API requests and warm
 * serverless invocations, but rebuild it when DATABASE_URL changes (e.g.
 * SQLite -> Postgres) so a stale client never keeps pointing at the old
 * database.
 *
 * The client runs without the Rust query engine (`engineType = "client"` in
 * prisma/schema.prisma), so it needs a driver adapter. `pg` keeps its own
 * connection pool, which matters on Netlify Functions where every cold start
 * would otherwise open a fresh TCP connection.
 */
const globalForPrisma = globalThis as unknown as {
  cinemaPrisma?: PrismaClient
  cinemaPrismaUrl?: string
  cinemaPrismaVersion?: number
}

/**
 * Bump when the shape of the cached client changes so a running dev server
 * rebuilds it instead of keeping the previous instance across HMR.
 */
const CLIENT_VERSION = 2

const url = process.env.DATABASE_URL ?? ''

/**
 * Prisma Postgres serves application traffic through PgBouncer in transaction
 * mode. That pooler occasionally drops a backend connection, which node-postgres
 * reports as SQLSTATE 08P01 ("server conn crashed?") or a socket error on the
 * query that was running when it died. These failures are transient: the next
 * query gets a fresh connection. Retrying reads keeps one dropped connection
 * from surfacing as a user-facing "could not query the database" error.
 *
 * Mutations are deliberately not retried: a connection can die after Postgres
 * committed the statement, so replaying a write could apply it twice.
 */
const READ_OPERATIONS = new Set([
  'findUnique',
  'findUniqueOrThrow',
  'findFirst',
  'findFirstOrThrow',
  'findMany',
  'count',
  'aggregate',
  'groupBy',
])

const MAX_ATTEMPTS = 3
const RETRY_DELAY_MS = 200

function isTransientDatabaseError(error: unknown): boolean {
  const codes = new Set<string>()
  let messages = ''
  let current: unknown = error

  // Prisma wraps driver errors, so look at the whole cause chain.
  for (let depth = 0; current && depth < 5; depth += 1) {
    if (typeof current !== 'object') break
    const record = current as Record<string, unknown>
    for (const key of ['code', 'originalCode'] as const) {
      if (typeof record[key] === 'string') codes.add(record[key] as string)
    }
    if (typeof record.message === 'string') messages += ` ${record.message}`
    current = record.cause
  }

  for (const code of codes) {
    // SQLSTATE class 08: connection exception.
    if (code.startsWith('08')) return true
    // admin_shutdown, crash_shutdown, cannot_connect_now.
    if (code === '57P01' || code === '57P02' || code === '57P03') return true
    // Prisma: can't reach database, timed out, server closed the connection,
    // pool wait timed out.
    if (['P1001', 'P1002', 'P1008', 'P1017', 'P2024'].includes(code)) {
      return true
    }
    if (
      [
        'ECONNRESET',
        'ECONNREFUSED',
        'ETIMEDOUT',
        'EPIPE',
        'ENETUNREACH',
        'EHOSTUNREACH',
      ].includes(code)
    ) {
      return true
    }
  }

  return /server conn crashed|connection terminated unexpectedly|connection closed|socket hang up|connection reset|terminated due to connection timeout|timeout exceeded when trying to connect/i.test(
    messages,
  )
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function createClient(): PrismaClient {
  if (!url) {
    // Let Prisma surface a clear error on the first query instead of crashing
    // module load (the UI can still show the connect screen without a DB).
    return new PrismaClient({ log: logLevel() })
  }

  const base = new PrismaClient({
    adapter: new PrismaPg(
      {
        connectionString: url,
        // Fail with a real error instead of hanging when the host is unreachable.
        connectionTimeoutMillis: 10_000,
        // Drop TCP connections the pooler has already killed instead of
        // handing them to the next query.
        keepAlive: true,
        // Recycle pooled connections periodically; the pooler keeps its own
        // idle timeout and backend lifetime.
        maxUses: 1_000,
        maxLifetimeSeconds: 300,
      },
      {
        onPoolError: (error) => {
          // An idle connection died (e.g. the pooler closed it). The pool
          // replaces it on the next query, so this is not a request failure.
          console.warn('[db] idle connection closed:', error.message)
        },
      },
    ),
    log: logLevel(),
  })

  return base.$extends({
    query: {
      async $allOperations({ operation, args, query }) {
        if (!READ_OPERATIONS.has(operation)) return query(args)

        for (let attempt = 1; ; attempt += 1) {
          try {
            return await query(args)
          } catch (error) {
            if (attempt >= MAX_ATTEMPTS || !isTransientDatabaseError(error)) {
              throw error
            }
            console.warn(
              `[db] transient ${operation} failure (attempt ${attempt}/${MAX_ATTEMPTS}), retrying`,
            )
            await sleep(RETRY_DELAY_MS * attempt)
          }
        }
      },
    },
  }) as unknown as PrismaClient
}

function logLevel(): Array<'error' | 'warn'> {
  return process.env.NODE_ENV === 'production' ? ['error'] : ['error', 'warn']
}

const canReuseClient =
  globalForPrisma.cinemaPrisma &&
  globalForPrisma.cinemaPrismaUrl === url &&
  globalForPrisma.cinemaPrismaVersion === CLIENT_VERSION

export const prisma = canReuseClient
  ? (globalForPrisma.cinemaPrisma as PrismaClient)
  : createClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.cinemaPrisma = prisma
  globalForPrisma.cinemaPrismaUrl = url
  globalForPrisma.cinemaPrismaVersion = CLIENT_VERSION
}
