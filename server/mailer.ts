import { env } from "./env"

/**
 * Outgoing mail for account emails.
 *
 * Four transports, picked by `MAIL_TRANSPORT` or inferred from whichever
 * credentials exist:
 *
 *   smtp     any SMTP relay (Gmail, Mailjet, Brevo, Zoho, Postmark, …)
 *   resend   Resend's HTTP API
 *   brevo    Brevo's HTTP API
 *   console  no credentials: prints the message to the terminal (dev only)
 *
 * Netlify Functions cannot run a real SMTP server (port 25 is blocked and
 * there is no long-lived process), so "your own mailer" means your own
 * credentials calling a relay — which is what this module does.
 */

export type MailTransportName = "smtp" | "resend" | "brevo" | "console"

export interface MailAddress {
  name: string
  email: string
}

export interface MailMessage {
  to: string
  subject: string
  text: string
  html: string
}

/** A failure we can show the user without leaking provider internals. */
export class MailError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message)
    this.name = "MailError"
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Accepts `Name <address@example.com>` or a bare address. */
export function parseAddress(value: string): MailAddress | null {
  const raw = value.trim()
  if (!raw) return null

  const angled = /^(.*)<([^<>]+)>$/.exec(raw)
  if (angled) {
    const email = angled[2].trim()
    if (!EMAIL_PATTERN.test(email)) return null
    const name = angled[1].trim().replace(/^["']|["']$/g, "") || env.mail.appName
    return { name, email }
  }

  return EMAIL_PATTERN.test(raw) ? { name: env.mail.appName, email: raw } : null
}

export function formatAddress(address: MailAddress): string {
  return `${address.name} <${address.email}>`
}

function smtpConfigured(): boolean {
  return Boolean(env.mail.smtpHost)
}

/**
 * Which transport will be used. Throws `MailError` when `MAIL_TRANSPORT`
 * names a transport whose credentials are missing — a typo in `.env` should
 * fail loudly instead of silently falling back to the console.
 */
export function resolveTransport(): MailTransportName {
  const forced = env.mail.transport

  if (forced && forced !== "auto") {
    switch (forced) {
      case "console":
        return "console"
      case "smtp":
        if (smtpConfigured()) return "smtp"
        throw new MailError(
          "MAIL_TRANSPORT=smtp but SMTP_HOST is not set. Add SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS.",
        )
      case "resend":
        if (env.mail.resendApiKey) return "resend"
        throw new MailError("MAIL_TRANSPORT=resend but RESEND_API_KEY is not set.")
      case "brevo":
        if (env.mail.brevoApiKey) return "brevo"
        throw new MailError("MAIL_TRANSPORT=brevo but BREVO_API_KEY is not set.")
      default:
        throw new MailError(
          `Unknown MAIL_TRANSPORT "${forced}". Use auto, smtp, resend, brevo or console.`,
        )
    }
  }

  if (env.mail.resendApiKey) return "resend"
  if (env.mail.brevoApiKey) return "brevo"
  if (smtpConfigured()) return "smtp"
  return "console"
}

export interface MailerStatus {
  transport: MailTransportName | "invalid"
  configured: boolean
  from: string | null
  error?: string
}

/** Safe to expose: describes configuration, never the credentials. */
export function mailerStatus(): MailerStatus {
  try {
    const transport = resolveTransport()
    const sender = parseAddress(env.mail.from)
    return {
      transport,
      configured: transport !== "console" && Boolean(sender),
      from: sender ? formatAddress(sender) : null,
      ...(transport !== "console" && !sender
        ? { error: "MAIL_FROM is missing or not a valid address." }
        : {}),
    }
  } catch (error) {
    return {
      transport: "invalid",
      configured: false,
      from: null,
      error: error instanceof Error ? error.message : "Invalid mail configuration.",
    }
  }
}

/** True when a real provider is configured (console transport is not). */
export function isMailConfigured(): boolean {
  return mailerStatus().configured
}

async function readError(response: Response): Promise<string> {
  const body = await response.text().catch(() => "")
  if (!body) return `${response.status} ${response.statusText}`.trim()

  try {
    const parsed = JSON.parse(body) as Record<string, unknown>
    const message =
      parsed.message ?? parsed.error ?? parsed.errors ?? parsed.Error
    if (typeof message === "string") return `${response.status}: ${message}`
  } catch {
    // Fall through to the raw body.
  }

  return `${response.status}: ${body.slice(0, 300)}`
}

interface CachedTransporter {
  key: string
  send: (message: Record<string, unknown>) => Promise<unknown>
}

let cachedTransporter: CachedTransporter | null = null

/**
 * Builds (and caches) the nodemailer transport. Imported lazily so the other
 * transports never pay for loading it, and so a missing optional dependency
 * cannot break the API at module load.
 */
async function smtpTransporter(): Promise<CachedTransporter> {
  const { smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass } = env.mail
  const key = `${smtpHost}:${smtpPort}:${smtpSecure ? "tls" : "plain"}:${smtpUser}`

  if (cachedTransporter?.key === key) return cachedTransporter

  const module_ = (await import("nodemailer")) as unknown as {
    createTransport?: (options: Record<string, unknown>) => {
      sendMail: (message: Record<string, unknown>) => Promise<unknown>
    }
    default?: {
      createTransport: (options: Record<string, unknown>) => {
        sendMail: (message: Record<string, unknown>) => Promise<unknown>
      }
    }
  }

  const createTransport = module_.createTransport ?? module_.default?.createTransport
  if (!createTransport) {
    throw new MailError("nodemailer is not available. Run `npm install` and retry.")
  }

  const transporter = createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpSecure,
    ...(smtpUser ? { auth: { user: smtpUser, pass: smtpPass } } : {}),
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 20_000,
  })

  cachedTransporter = {
    key,
    send: (message) => transporter.sendMail(message),
  }
  return cachedTransporter
}

async function sendViaResend(
  message: MailMessage,
  sender: MailAddress,
  replyTo: MailAddress | null,
): Promise<void> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.mail.resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: formatAddress(sender),
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
      ...(replyTo ? { reply_to: replyTo.email } : {}),
    }),
  })

  if (!response.ok) {
    throw new MailError(`Resend rejected the message (${await readError(response)}).`)
  }
}

async function sendViaBrevo(
  message: MailMessage,
  sender: MailAddress,
  replyTo: MailAddress | null,
): Promise<void> {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": env.mail.brevoApiKey,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: sender.name, email: sender.email },
      to: [{ email: message.to }],
      subject: message.subject,
      htmlContent: message.html,
      textContent: message.text,
      ...(replyTo ? { replyTo: { email: replyTo.email, name: replyTo.name } } : {}),
    }),
  })

  if (!response.ok) {
    throw new MailError(`Brevo rejected the message (${await readError(response)}).`)
  }
}

async function sendViaSmtp(
  message: MailMessage,
  sender: MailAddress,
  replyTo: MailAddress | null,
): Promise<void> {
  const transporter = await smtpTransporter()

  try {
    await transporter.send({
      from: formatAddress(sender),
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
      ...(replyTo ? { replyTo: formatAddress(replyTo) } : {}),
    })
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new MailError(`SMTP delivery failed (${reason}).`)
  }
}

/**
 * Sends one message. Throws `MailError` when the transport is unusable or the
 * provider rejects the message, so callers can roll back and tell the user.
 */
export async function sendMail(message: MailMessage): Promise<void> {
  if (!EMAIL_PATTERN.test(message.to)) {
    throw new MailError("That recipient address is not valid.")
  }

  const transport = resolveTransport()

  if (transport === "console") {
    if (env.isProduction) {
      throw new MailError(
        "Email delivery is not configured. Set MAIL_FROM plus SMTP_*, RESEND_API_KEY or BREVO_API_KEY.",
      )
    }

    console.info(
      [
        "",
        "--------------------------------------------------------------",
        "[mail] (console transport - nothing was actually sent)",
        `[mail] To:      ${message.to}`,
        `[mail] Subject: ${message.subject}`,
        "",
        message.text,
        "--------------------------------------------------------------",
        "",
      ].join("\n"),
    )
    return
  }

  const sender = parseAddress(env.mail.from)
  if (!sender) {
    throw new MailError(
      'MAIL_FROM is missing or invalid. Use the form "Cinéma <no-reply@example.com>".',
    )
  }

  const replyTo = env.mail.replyTo ? parseAddress(env.mail.replyTo) : null

  switch (transport) {
    case "resend":
      return sendViaResend(message, sender, replyTo)
    case "brevo":
      return sendViaBrevo(message, sender, replyTo)
    case "smtp":
      return sendViaSmtp(message, sender, replyTo)
  }
}
