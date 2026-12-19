import { existsSync, readFileSync } from "node:fs"
import path from "node:path"

/**
 * The API runs inside the Vite dev server, so load `.env` ourselves.
 * `process.loadEnvFile` never overrides variables that already exist, and a
 * Vite restart reuses the same process — so we parse the file and override.
 */
const envPath = path.resolve(process.cwd(), ".env")

if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line)
    if (!match) continue

    const [, key, raw] = match
    let value = raw
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    } else {
      const comment = value.indexOf(" #")
      if (comment !== -1) value = value.slice(0, comment).trim()
    }

    // Empty placeholders must not clobber variables supplied by the platform
    // or the shell. Without this, a `.env` with `SOME_API_KEY=""` would erase
    // a key configured in the hosting provider's environment.
    if (value === "" && process.env[key] !== undefined) continue

    process.env[key] = value
  }
}

const trimSlash = (value: string) => value.replace(/\/+$/, "")
const text = (value: string | undefined) => (value ?? "").trim()
const flag = (value: string | undefined) =>
  /^(1|true|yes|on)$/i.test(text(value))

/**
 * Netlify does not always export NODE_ENV at function runtime, but Lambda
 * always sets AWS_LAMBDA_FUNCTION_NAME. Treat both as production so cookies
 * stay Secure and auth throttling stays on.
 */
const isProduction =
  process.env.NODE_ENV === "production" ||
  Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME)

export const env = {
  authSecret:
    process.env.AUTH_SECRET ||
    (isProduction ? "" : "cinema-dev-secret-change-me"),
  databaseUrl: process.env.DATABASE_URL ?? "",
  supabaseUrl: trimSlash(process.env.SUPABASE_URL ?? ""),
  supabaseAnonKey:
    process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || "",
  supabaseAdminKey:
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    "",
  supabaseKey:
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    "",
  avatarBucket: process.env.SUPABASE_AVATARS_BUCKET || "avatars",

  /**
   * Outgoing mail. The app sends its own account emails through whichever
   * provider is configured; Supabase Auth is only used as the identity store
   * (users + password checks), never as the mailer.
   *
   * `transport` is `auto` unless `MAIL_TRANSPORT` says otherwise, in which
   * case it is inferred from whichever credentials are present.
   */
  mail: {
    transport: text(process.env.MAIL_TRANSPORT).toLowerCase(),
    from: text(process.env.MAIL_FROM),
    replyTo: text(process.env.MAIL_REPLY_TO),
    appName: text(process.env.MAIL_APP_NAME) || "Cinéma",
    smtpHost: text(process.env.SMTP_HOST),
    smtpPort: Number.parseInt(text(process.env.SMTP_PORT), 10) || 587,
    smtpSecure: flag(process.env.SMTP_SECURE),
    smtpUser: text(process.env.SMTP_USER),
    smtpPass: text(process.env.SMTP_PASS),
    resendApiKey: text(process.env.RESEND_API_KEY),
    brevoApiKey: text(process.env.BREVO_API_KEY),
  },
  publicAppUrl: trimSlash(
    process.env.PUBLIC_APP_URL ||
      (isProduction ? "https://watchmovies21.netlify.app" : ""),
  ),
  isProduction,
} as const

export const avatarStorageConfigured = Boolean(
  env.supabaseUrl && env.supabaseKey,
)
