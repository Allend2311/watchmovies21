import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { env } from './env'

const KEY_LENGTH = 64
const SESSION_DAYS = 30

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, KEY_LENGTH).toString('hex')
  return `scrypt$${salt}$${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split('$')
  if (scheme !== 'scrypt' || !salt || !hash) return false

  const expected = Buffer.from(hash, 'hex')
  const candidate = scryptSync(password, salt, KEY_LENGTH)
  if (expected.length !== candidate.length) return false

  return timingSafeEqual(expected, candidate)
}

function sign(value: string): string {
  return createHmac('sha256', env.authSecret).update(value).digest('base64url')
}

export function createSessionToken(userId: string, sessionVersion = 0): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      exp: Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000,
      v: sessionVersion,
    }),
  ).toString('base64url')

  return `${payload}.${sign(payload)}`
}

export interface SessionPayload {
  sub: string
  /** Session generation; a bump invalidates sessions issued before it. */
  v: number
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token) return null

  const [payload, signature] = token.split('.')
  if (!payload || !signature) return null

  const expected = sign(payload)
  if (expected.length !== signature.length) return null
  if (!timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return null

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string
      exp?: number
      v?: number
    }
    if (!data.sub || typeof data.exp !== 'number' || data.exp < Date.now()) return null
    return { sub: data.sub, v: typeof data.v === 'number' ? data.v : 0 }
  } catch {
    return null
  }
}
