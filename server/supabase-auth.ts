import { env } from "./env"

interface SupabaseUser {
  id: string

  email?: string

  email_confirmed_at?: string | null

  user_metadata?: Record<string, unknown>
}

interface AuthSession {
  access_token: string

  user: SupabaseUser
}

export class SupabaseAuthError extends Error {
  public status: number
  public code: string
  /** Supabase's `error_id`, used to find the matching entry in Auth logs. */
  public errorId: string

  constructor(
    status: unknown,
    code: unknown,
    message: unknown,
    errorId?: unknown,
  ) {
    super(typeof message === "string" ? message : "Supabase Auth request failed.")
    this.status =
      typeof status === "number" && Number.isFinite(status) ? status : 502
    this.code = typeof code === "string" ? code : ""
    this.errorId = typeof errorId === "string" ? errorId : ""

    this.name = "SupabaseAuthError"
  }
}

function requireAuthConfig(admin = false) {
  if (
    !env.supabaseUrl ||
    !env.supabaseAnonKey ||
    (admin && !env.supabaseAdminKey)
  ) {
    throw new Error(
      admin
        ? "Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY)."
        : "Set SUPABASE_URL and SUPABASE_ANON_KEY (or SUPABASE_PUBLISHABLE_KEY).",
    )
  }
}

async function authRequest<T>(
  path: string,

  options: {
    method?: string

    body?: unknown

    accessToken?: string

    admin?: boolean
  } = {},
): Promise<T> {
  requireAuthConfig(options.admin)

  const headers: Record<string, string> = {
    apikey: options.admin ? env.supabaseAdminKey : env.supabaseAnonKey,

    "Content-Type": "application/json",
  }

  if (options.accessToken)
    headers.Authorization = `Bearer ${options.accessToken}`
  else if (options.admin)
    headers.Authorization = `Bearer ${env.supabaseAdminKey}`

  const response = await fetch(`${env.supabaseUrl}/auth/v1${path}`, {
    method: options.method ?? "POST",

    headers,

    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })

  if (!response.ok) {
    const text = await response.text()

    let payload: {
      code?: string
      error_code?: string
      error_id?: string
      msg?: string
      message?: string
    } = {}

    try {
      payload = (JSON.parse(text) as typeof payload)
    } catch {
      // Keep the response body out of user-facing errors.
    }

    throw new SupabaseAuthError(
      response.status,

      typeof payload.code === "string"
        ? payload.code
        : typeof payload.error_code === "string"
          ? payload.error_code
          : "",

      typeof payload.msg === "string"
        ? payload.msg
        : typeof payload.message === "string"
          ? payload.message
          : text.slice(0, 300),

      payload.error_id,
    )
  }

  const text = await response.text()
  return (text ? JSON.parse(text) : {}) as T
}

export function signUp(
  email: string,
  password: string,
  name: string,
  redirectTo?: string,
) {
  const query = redirectTo
    ? `?redirect_to=${encodeURIComponent(redirectTo)}`
    : ""

  return authRequest<{
    user: SupabaseUser
    access_token?: string
    session?: AuthSession | null
  }>(
    `/signup${query}`,

    { body: { email, password, data: { name } } },
  )
}

export function signIn(email: string, password: string) {
  return authRequest<AuthSession>("/token?grant_type=password", {
    body: { email, password },
  })
}

/**
 * Creates a user without sending Supabase's own confirmation email.
 *
 * `email_confirm: false` keeps the account unconfirmed, so `signIn` still
 * answers `email_not_confirmed` until our own verification link is opened.
 * The admin endpoint never triggers Supabase's mailer, which is the point:
 * `server/mailer.ts` owns delivery.
 */
export function createUnconfirmedUser(
  email: string,
  password: string,
  name: string,
) {
  return authRequest<SupabaseUser>("/admin/users", {
    admin: true,
    body: {
      email,
      password,
      email_confirm: false,
      user_metadata: { name },
    },
  })
}

/** Marks the address confirmed; safe to call when it already is. */
export function confirmUser(userId: string) {
  return authRequest<SupabaseUser>(
    `/admin/users/${encodeURIComponent(userId)}`,
    { method: "PUT", admin: true, body: { email_confirm: true } },
  )
}

/** Used to undo a signup when the verification email could not be sent. */
export function deleteUser(userId: string) {
  return authRequest<unknown>(
    `/admin/users/${encodeURIComponent(userId)}?should_soft_delete=false`,
    {
      method: "DELETE",
      admin: true,
      body: { should_soft_delete: false },
    },
  )
}

/**
 * Looks a user up by email. GoTrue's `filter` is a prefix/contains match, so
 * the result is narrowed to an exact, case-insensitive address.
 */
export async function findUserByEmail(
  email: string,
): Promise<SupabaseUser | null> {
  const result = await authRequest<{ users?: SupabaseUser[] }>(
    `/admin/users?filter=${encodeURIComponent(email)}&per_page=100`,
    { method: "GET", admin: true },
  )

  const users = Array.isArray(result.users) ? result.users : []
  const wanted = email.trim().toLowerCase()

  return (
    users.find((user) => user.email?.trim().toLowerCase() === wanted) ?? null
  )
}

/** Resolves the user behind an access token from a confirmation link. */
export function getUserFromToken(accessToken: string) {
  return authRequest<SupabaseUser>("/user", {
    method: "GET",
    accessToken,
  })
}

export function authErrorMessage(
  error: unknown,
  action: string,
): { status: number; message: string } {
  if (!(error instanceof SupabaseAuthError)) {
    return {
      status: 503,

      message:
        error instanceof Error
          ? error.message
          : "Supabase Auth is not configured.",
    }
  }

  if (error.code === "invalid_credentials") {
    return { status: 401, message: "Email or password is incorrect." }
  }

  if (error.code === "email_not_confirmed") {
    return {
      status: 403,
      message: "Check your email and confirm your account before signing in.",
    }
  }

  if (error.code === "weak_password") {
    return { status: 400, message: "Choose a stronger password." }
  }

  if (error.code === "user_already_exists" || error.code === "email_exists") {
    return {
      status: 409,
      message: "An account with this email already exists. Try signing in.",
    }
  }

  if (error.status === 429 || error.code === "over_email_send_rate_limit") {
    return {
      status: 429,
      message:
        "Too many signup attempts right now. Wait a few minutes and try again.",
    }
  }

  console.error(
    `[supabase-auth:${action}]`,
    error.status,
    error.code,
    error.errorId,
    error.message,
  )

  return {
    status: 502,
    message: env.isProduction
      ? "Supabase Auth could not complete the request. Check your Supabase Auth configuration."
      : `Supabase Auth returned ${error.status}${error.code ? ` (${error.code})` : ""}: ${error.message}`,
  }
}
