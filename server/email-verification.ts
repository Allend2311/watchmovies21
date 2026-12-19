import { createHmac, timingSafeEqual } from "node:crypto"
import { env } from "./env"

/**
 * Signed, stateless email-verification tokens.
 *
 * The token is an HMAC over `{ email, Supabase user id, expiry }`, keyed with
 * `AUTH_SECRET` under its own purpose prefix so a session cookie can never be
 * replayed as a verification link (or the reverse). Nothing is stored in the
 * database, so a link keeps working across deploys and serverless cold starts.
 */

const PURPOSE = "email-verify:v1"
export const VERIFICATION_TTL_HOURS = 24
const TTL_MS = VERIFICATION_TTL_HOURS * 60 * 60 * 1000

export interface VerificationToken {
  email: string
  /** Supabase Auth user id; the confirmation is applied to this user. */
  userId: string
  expiresAt: number
}

function signingKey(): string {
  return `${env.authSecret}:${PURPOSE}`
}

function sign(payload: string): string {
  return createHmac("sha256", signingKey()).update(payload).digest("base64url")
}

export function createVerificationToken(
  email: string,
  userId: string,
  now = Date.now(),
): string {
  const payload = Buffer.from(
    JSON.stringify({ e: email, u: userId, x: now + TTL_MS }),
  ).toString("base64url")

  return `${payload}.${sign(payload)}`
}

export function verifyVerificationToken(
  token: string,
  now = Date.now(),
): VerificationToken | null {
  const [payload, signature] = token.split(".")
  if (!payload || !signature) return null

  const expected = sign(payload)
  if (expected.length !== signature.length) return null
  if (!timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) {
    return null
  }

  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { e?: unknown; u?: unknown; x?: unknown }

    if (
      typeof data.e !== "string" ||
      typeof data.u !== "string" ||
      typeof data.x !== "number" ||
      data.x < now
    ) {
      return null
    }

    return { email: data.e, userId: data.u, expiresAt: data.x }
  } catch {
    return null
  }
}

/** Absolute link the user clicks. The frontend reads `#verify=…`. */
export function verificationUrl(origin: string, token: string): string {
  return `${origin.replace(/\/+$/, "")}/#verify=${encodeURIComponent(token)}`
}
