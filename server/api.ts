import type { IncomingMessage, ServerResponse } from "node:http"
import type { User } from "@prisma/client"
import { env } from "./env"
import { prisma } from "./db"
import { createSessionToken, verifySessionToken } from "./auth"
import {
  SupabaseAuthError,
  authErrorMessage,
  confirmUser,
  createUnconfirmedUser,
  deleteUser,
  findUserByEmail,
  getUserFromToken,
  signIn as supabaseSignIn,
} from "./supabase-auth"
import { MailError, mailerStatus, sendMail } from "./mailer"
import { testEmail, verificationEmail } from "./email-templates"
import {
  VERIFICATION_TTL_HOURS,
  createVerificationToken,
  verificationUrl,
  verifyVerificationToken,
} from "./email-verification"
import {
  HttpError,
  SESSION_COOKIE,
  clearedSessionCookie,
  parseCookies,
  readJson,
  sendJson,
  sessionCookie,
} from "./http"
import { avatarStorageConfigured, uploadAvatar } from "./storage"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const NAME_MIN = 2
const NAME_MAX = 50
const PASSWORD_MIN = 8

interface CredentialsBody {
  email?: unknown
  password?: unknown
  name?: unknown
}

interface AvatarBody {
  dataUrl?: unknown
}

function userName(
  metadata: Record<string, unknown> | undefined,
  fallback: string,
): string {
  return typeof metadata?.name === "string" && metadata.name.trim()
    ? metadata.name.trim()
    : fallback
}

async function syncLocalUser(email: string, name: string): Promise<User> {
  const existing = await prisma.user.findUnique({ where: { email } })
  if (!existing)
    return prisma.user.create({ data: { email, name, passwordHash: null } })

  const clearLegacyPassword = existing.passwordHash !== null
  return prisma.user.update({
    where: { id: existing.id },
    data: {
      name: existing.name || name,
      passwordHash: null,
      ...(clearLegacyPassword ? { sessionVersion: { increment: 1 } } : {}),
    },
  })
}

function setUserSession(res: ServerResponse, user: User) {
  res.setHeader(
    "Set-Cookie",
    sessionCookie(createSessionToken(user.id, user.sessionVersion)),
  )
}

function publicUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    name: user.name ?? user.email.split("@")[0],
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
  }
}

function cleanName(value: unknown): string {
  const name =
    typeof value === "string" ? value.trim().replace(/\s+/g, " ") : ""
  if (name.length < NAME_MIN)
    throw new HttpError(400, "Please enter your name.")
  if (name.length > NAME_MAX)
    throw new HttpError(400, `Names must be ${NAME_MAX} characters or fewer.`)
  return name
}

function cleanEmail(value: unknown): string {
  const email = typeof value === "string" ? value.trim().toLowerCase() : ""
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    throw new HttpError(400, "Enter a valid email address.")
  }
  return email
}

function cleanPassword(value: unknown): string {
  const password = typeof value === "string" ? value : ""
  if (password.length < PASSWORD_MIN) {
    throw new HttpError(
      400,
      `Passwords need at least ${PASSWORD_MIN} characters.`,
    )
  }
  if (password.length > 200)
    throw new HttpError(400, "That password is too long.")
  return password
}

const attempts = new Map<string, { count: number; resetAt: number }>()

/**
 * Throttles auth attempts per client. Disabled outside production: the dev
 * server is single-user and every request shares one localhost IP, so limits
 * only ever lock the developer out.
 */
function rateLimit(key: string, max = 30, windowMs = 5 * 60 * 1000) {
  if (!env.isProduction) return

  const now = Date.now()
  const entry = attempts.get(key)

  if (!entry || entry.resetAt < now) {
    if (attempts.size > 2000) attempts.clear()
    attempts.set(key, { count: 1, resetAt: now + windowMs })
    return
  }

  entry.count += 1
  if (entry.count > max) {
    const minutes = Math.max(1, Math.ceil((entry.resetAt - now) / 60_000))
    throw new HttpError(
      429,
      `Too many attempts. Try again in ${minutes} minute${
        minutes === 1 ? "" : "s"
      }.`,
    )
  }
}

function clientKey(req: IncomingMessage): string {
  const forwarded = req.headers["x-forwarded-for"]
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded
  return (raw?.split(",")[0] ?? req.socket.remoteAddress ?? "unknown").trim()
}

/**
 * Turns a mailer failure into a user-facing error. In development the provider
 * reason is included (it is the fastest way to fix credentials); in production
 * it stays in the server log so relay details never reach the browser.
 */
function mailDeliveryError(error: unknown): HttpError {
  console.error("[mail] delivery failed:", error)

  if (error instanceof MailError && !env.isProduction) {
    return new HttpError(502, `Email delivery failed: ${error.message}`)
  }

  return new HttpError(
    502,
    "We could not send the confirmation email. Please try again in a moment.",
  )
}

async function currentUser(req: IncomingMessage): Promise<User | null> {
  const token = parseCookies(req)[SESSION_COOKIE]
  const payload = verifySessionToken(token)
  if (!payload) return null

  const user = await prisma.user.findUnique({ where: { id: payload.sub } })
  if (!user || user.sessionVersion !== payload.v) return null
  return user
}

/** Public origin used to build absolute email links. */
function appOrigin(req: IncomingMessage): string {
  const origin = req.headers.origin
  if (!env.isProduction && typeof origin === "string") {
    try {
      const parsed = new URL(origin)
      const sameHost = parsed.host === req.headers.host
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(
        parsed.hostname,
      )
      // In development the link should come back to whatever address the
      // developer is using (localhost, a LAN IP, or the preview proxy).
      if (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        (local || sameHost)
      ) {
        return parsed.origin
      }
    } catch {
      // Ignore malformed Origin headers and fall back to the configured URL.
    }
  }

  if (env.publicAppUrl) return env.publicAppUrl

  if (typeof origin === "string" && /^https?:\/\//.test(origin)) {
    return origin.replace(/\/+$/, "")
  }

  const forwardedHost = req.headers["x-forwarded-host"]
  const host = Array.isArray(forwardedHost)
    ? forwardedHost[0]
    : forwardedHost || req.headers.host
  const proto = env.isProduction ? "https" : "http"
  return `${proto}://${host ?? "localhost:8443"}`
}

async function requireUser(req: IncomingMessage): Promise<User> {
  const user = await currentUser(req)
  if (!user) throw new HttpError(401, "Please sign in to continue.")
  return user
}

interface VerificationTarget {
  email: string
  userId: string
  name: string
}

/** Builds the signed link, sends the email, and returns the URL. */
async function sendVerificationEmail(
  req: IncomingMessage,
  target: VerificationTarget,
): Promise<string> {
  const token = createVerificationToken(target.email, target.userId)
  const url = verificationUrl(appOrigin(req), token)

  await sendMail(
    verificationEmail({
      to: target.email,
      name: target.name,
      url,
      expiresInHours: VERIFICATION_TTL_HOURS,
    }),
  )

  return url
}

function sendConfirmationRequired(res: ServerResponse, url: string) {
  return sendJson(res, 200, {
    confirmationRequired: true,
    // Dev convenience: with the console transport nothing is really sent, so
    // hand the link back instead of making the developer read the server log.
    ...(mailerStatus().transport === "console" && !env.isProduction
      ? { verificationUrl: url }
      : {}),
  })
}

export async function handleApi(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const method = req.method ?? "GET"
  const url = new URL(req.url ?? "/", "http://localhost")
  // The Vite dev middleware strips the `/api` mount; the Netlify Function
  // receives the full path, so normalise both to `/health`, `/auth/login`, …
  const path =
    url.pathname.replace(/^\/api(?=\/|$)/, "").replace(/\/+$/, "") || "/"

  try {
    if (method === "GET" && path === "/health") {
      const mail = mailerStatus()
      return sendJson(res, 200, {
        ok: true,
        avatarStorage: avatarStorageConfigured,
        mail: {
          transport: mail.transport,
          configured: mail.configured,
          from: mail.from,
          ...(mail.error ? { error: mail.error } : {}),
        },
      })
    }

    // Development-only smoke test for the configured mail transport.
    if (method === "POST" && path === "/mail/test") {
      if (env.isProduction) throw new HttpError(404, "Not found.")

      const body = await readJson<{ to?: unknown }>(req)
      const to = cleanEmail(body.to)
      const status = mailerStatus()

      if (status.transport === "invalid") {
        throw new HttpError(
          503,
          status.error ?? "The mail configuration is invalid.",
        )
      }

      await sendMail(testEmail({ to, transport: status.transport }))

      return sendJson(res, 200, {
        ok: true,
        transport: status.transport,
        from: status.from,
        // With the console transport the message only reaches the terminal.
        ...(status.transport === "console" ? { delivered: false } : { delivered: true }),
      })
    }

    if (env.isProduction) {
      const hasDatabase = Boolean(env.databaseUrl)
      const hasSupabaseAuth = Boolean(env.supabaseUrl && env.supabaseAnonKey)
      if (env.authSecret.length < 32 || !hasDatabase || !hasSupabaseAuth) {
        throw new HttpError(
          503,
          "Server authentication is not configured. Check the Netlify environment variables.",
        )
      }
    }

    if (method === "GET" && path === "/auth/me") {
      const user = await currentUser(req)
      if (!user) throw new HttpError(401, "Not signed in.")
      return sendJson(res, 200, { user: publicUser(user) })
    }

    if (method === "POST" && path === "/auth/register") {
      rateLimit(`register:${clientKey(req)}`, 10)

      const body = await readJson<CredentialsBody>(req)
      const name = cleanName(body.name)
      const email = cleanEmail(body.email)
      const password = cleanPassword(body.password)

      const existing = await prisma.user.findUnique({ where: { email } })
      if (existing) {
        throw new HttpError(
          409,
          "An account with this email already exists. Try signing in instead.",
        )
      }

      // An address can already exist in Supabase without a local account:
      // the previous attempt never confirmed. Resend instead of failing.
      const pending = await findUserByEmail(email).catch((error: unknown) => {
        console.error("[auth:register] Supabase lookup failed:", error)
        return null
      })

      if (pending?.email_confirmed_at) {
        throw new HttpError(
          409,
          "An account with this email already exists. Try signing in instead.",
        )
      }

      if (pending) {
        let url: string
        try {
          url = await sendVerificationEmail(req, {
            email,
            userId: pending.id,
            name: userName(pending.user_metadata, name),
          })
        } catch (error) {
          throw mailDeliveryError(error)
        }

        return sendConfirmationRequired(res, url)
      }

      // Create the identity without letting Supabase send its own email; the
      // account stays unconfirmed until our link is opened.
      let authUser: Awaited<ReturnType<typeof createUnconfirmedUser>>
      try {
        authUser = await createUnconfirmedUser(email, password, name)
      } catch (error) {
        const mapped = authErrorMessage(error, "signup")
        throw new HttpError(mapped.status, mapped.message)
      }

      let url: string
      try {
        url = await sendVerificationEmail(req, {
          email,
          userId: authUser.id,
          name,
        })
      } catch (error) {
        // Roll the identity back so retrying with the same address is not
        // blocked by "email already exists".
        await deleteUser(authUser.id).catch((cleanupError: unknown) => {
          console.error(
            "[auth:register] could not roll back the Supabase user:",
            cleanupError,
          )
        })
        throw mailDeliveryError(error)
      }

      return sendConfirmationRequired(res, url)
    }

    if (method === "POST" && path === "/auth/verify") {
      rateLimit(`verify:${clientKey(req)}`, 20)

      const body = await readJson<{
        token?: unknown
        access_token?: unknown
      }>(req)

      if (typeof body.token === "string" && body.token.length > 20) {
        const payload = verifyVerificationToken(body.token)
        if (!payload) {
          throw new HttpError(
            400,
            "This verification link is invalid or has expired.",
          )
        }

        let authUser: Awaited<ReturnType<typeof confirmUser>>
        try {
          authUser = await confirmUser(payload.userId)
        } catch (error) {
          if (error instanceof SupabaseAuthError && error.status === 404) {
            throw new HttpError(
              400,
              "This verification link is invalid or has expired.",
            )
          }
          const mapped = authErrorMessage(error, "verify")
          throw new HttpError(mapped.status, mapped.message)
        }

        const email = authUser.email?.trim().toLowerCase()
        if (!email || email !== payload.email) {
          throw new HttpError(
            400,
            "This verification link is invalid or has expired.",
          )
        }
        if (!authUser.email_confirmed_at) {
          throw new HttpError(
            502,
            "The address could not be confirmed. Please try the link again.",
          )
        }

        const name = userName(authUser.user_metadata, email.split("@")[0])
        const user = await syncLocalUser(email, name)
        setUserSession(res, user)
        return sendJson(res, 200, { user: publicUser(user) })
      }

      // Legacy links: Supabase sent these before the app owned delivery, and
      // any still sitting in an inbox should keep working.
      if (
        typeof body.access_token !== "string" ||
        body.access_token.length < 20
      ) {
        throw new HttpError(
          400,
          "This verification link is invalid or has expired.",
        )
      }

      let authUser: Awaited<ReturnType<typeof getUserFromToken>>
      try {
        authUser = await getUserFromToken(body.access_token)
      } catch (error) {
        // Any rejected token (malformed, expired, already used) is a bad link,
        // not a server problem — unless Supabase is rate limiting us.
        if (
          error instanceof SupabaseAuthError &&
          error.status >= 400 &&
          error.status < 500 &&
          error.status !== 429
        ) {
          throw new HttpError(
            400,
            "This verification link is invalid or has expired.",
          )
        }

        const mapped = authErrorMessage(error, "signin")
        throw new HttpError(mapped.status, mapped.message)
      }

      const email = authUser.email?.trim().toLowerCase()
      if (!email || !EMAIL_PATTERN.test(email) || !authUser.email_confirmed_at) {
        throw new HttpError(
          400,
          "This verification link is invalid or has expired.",
        )
      }

      const name = userName(authUser.user_metadata, email.split("@")[0])
      const user = await syncLocalUser(email, name)
      setUserSession(res, user)
      return sendJson(res, 200, { user: publicUser(user) })
    }

    if (method === "POST" && path === "/auth/resend-verification") {
      rateLimit(`resend:${clientKey(req)}`, 5, 15 * 60 * 1000)

      const body = await readJson<CredentialsBody>(req)
      const email = cleanEmail(body.email)

      // Never reveal whether an address exists. The response is identical for
      // "sent", "already confirmed" and "no such account".
      const alreadyRegistered = await prisma.user.findUnique({
        where: { email },
      })

      if (!alreadyRegistered) {
        let authUser: Awaited<ReturnType<typeof findUserByEmail>> = null
        try {
          authUser = await findUserByEmail(email)
        } catch (error) {
          console.error("[auth:resend] lookup failed:", error)
        }

        if (authUser && !authUser.email_confirmed_at) {
          try {
            await sendVerificationEmail(req, {
              email,
              userId: authUser.id,
              name: userName(authUser.user_metadata, email.split("@")[0]),
            })
          } catch (error) {
            throw mailDeliveryError(error)
          }
        }
      }

      return sendJson(res, 200, { ok: true })
    }

    if (method === "POST" && path === "/auth/login") {
      rateLimit(`login:${clientKey(req)}`, 20)

      const body = await readJson<CredentialsBody>(req)
      const email = cleanEmail(body.email)
      const password = cleanPassword(body.password)

      let session: Awaited<ReturnType<typeof supabaseSignIn>>
      try {
        session = await supabaseSignIn(email, password)
      } catch (error) {
        const mapped = authErrorMessage(error, "signin")
        throw new HttpError(mapped.status, mapped.message)
      }
      const sessionEmail = session.user.email?.trim().toLowerCase()
      if (!sessionEmail || sessionEmail !== email) {
        throw new HttpError(401, "Email or password is incorrect.")
      }
      const name = userName(session.user.user_metadata, email.split("@")[0])
      const user = await syncLocalUser(email, name)
      setUserSession(res, user)
      return sendJson(res, 200, { user: publicUser(user) })
    }

    if (method === "POST" && path === "/auth/logout") {
      res.setHeader("Set-Cookie", clearedSessionCookie())
      return sendJson(res, 200, { ok: true })
    }

    if (method === "PATCH" && path === "/auth/profile") {
      const user = await requireUser(req)
      const body = await readJson<CredentialsBody>(req)
      const name = cleanName(body.name)

      const updated = await prisma.user.update({
        where: { id: user.id },
        data: { name },
      })
      return sendJson(res, 200, { user: publicUser(updated) })
    }

    if (method === "POST" && path === "/auth/avatar") {
      const user = await requireUser(req)
      const body = await readJson<AvatarBody>(req)
      if (typeof body.dataUrl !== "string")
        throw new HttpError(400, "No image was provided.")

      const avatarUrl = await uploadAvatar(user.id, body.dataUrl)
      const updated = await prisma.user.update({
        where: { id: user.id },
        data: { avatarUrl },
      })

      return sendJson(res, 200, { user: publicUser(updated) })
    }

    if (method === "DELETE" && path === "/auth/avatar") {
      const user = await requireUser(req)
      const updated = await prisma.user.update({
        where: { id: user.id },
        data: { avatarUrl: null },
      })

      return sendJson(res, 200, { user: publicUser(updated) })
    }

    throw new HttpError(404, "Not found.")
  } catch (error) {
    if (error instanceof HttpError) {
      return sendJson(res, error.status, { error: error.message })
    }

    console.error("[api]", error)
    const developmentError =
      !env.isProduction && error instanceof Error
        ? error.message
            .replace(/(https?:\/\/)[^\s/@:]+(?::[^\s/@]*)?@/gi, "$1[redacted]@")
            .replace(/\b(?:eyJ[A-Za-z0-9_-]+\.){2}[A-Za-z0-9_-]+\b/g, "[redacted token]")
            .slice(0, 300)
        : null
    return sendJson(res, 500, {
      error: developmentError || "Something went wrong. Please try again.",
    })
  }
}
