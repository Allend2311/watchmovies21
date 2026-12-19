import { env } from "./env"
import type { MailMessage } from "./mailer"

/**
 * HTML + plain-text templates for account emails.
 *
 * Email clients are not browsers: everything is a table, all styles are
 * inline, and the palette is repeated as literals (no CSS variables). Colours
 * mirror `src/lib/theme.ts` so the mail matches the app.
 */

const INK = "#0b0b0f"
const MUTED = "#63636b"
const FAINT = "#8e8e96"
const BG = "#f7f7f5"
const SURFACE = "#ffffff"
const BORDER = "#e6e4df"
const LILAC = "#ece9ff"
const PEACH = "#ffe9dd"

interface LayoutOptions {
  /** Preheader text shown in the inbox list, hidden in the body. */
  preview: string
  heading: string
  body: string
  footer?: string
}

function layout({ preview, heading, body, footer }: LayoutOptions): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>${escapeHtml(heading)}</title>
  </head>
  <body style="margin:0;padding:0;background:${BG};">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preview)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BG};padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background:${SURFACE};border:1px solid ${BORDER};border-radius:24px;overflow:hidden;">
            <tr>
              <td style="padding:28px 28px 0 28px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="width:32px;height:32px;background:${INK};border-radius:10px;text-align:center;vertical-align:middle;">
                      <span style="color:#ffffff;font-size:13px;line-height:32px;">&#9654;</span>
                    </td>
                    <td style="padding-left:10px;font-family:'Inter Tight',Inter,Helvetica,Arial,sans-serif;font-size:18px;font-weight:600;color:${INK};letter-spacing:-0.02em;">
                      ${escapeHtml(env.mail.appName)}<span style="color:${FAINT};">.</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px 0 28px;font-family:Inter,Helvetica,Arial,sans-serif;">
                <h1 style="margin:0 0 10px 0;font-family:'Inter Tight',Inter,Helvetica,Arial,sans-serif;font-size:24px;line-height:1.25;font-weight:600;letter-spacing:-0.03em;color:${INK};">
                  ${escapeHtml(heading)}
                </h1>
                ${body}
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px 28px 28px;font-family:Inter,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:${FAINT};">
                ${footer ?? `You are receiving this because someone signed up for ${escapeHtml(env.mail.appName)} with this address. If that was not you, you can ignore this email.`}
              </td>
            </tr>
          </table>
          <div style="height:24px;line-height:24px;font-size:0;">&nbsp;</div>
          <div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:11px;color:${FAINT};">
            ${escapeHtml(env.mail.appName)} &middot; automated message, please do not reply
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function button(label: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0;">
  <tr>
    <td style="background:${INK};border-radius:12px;">
      <a href="${escapeHtml(href)}" style="display:inline-block;padding:14px 24px;font-family:Inter,Helvetica,Arial,sans-serif;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:12px;">
        ${escapeHtml(label)}
      </a>
    </td>
  </tr>
</table>`
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export interface VerificationEmailInput {
  to: string
  name?: string | null
  url: string
  expiresInHours: number
}

/** The signup confirmation email, with our own verification link. */
export function verificationEmail({
  to,
  name,
  url,
  expiresInHours,
}: VerificationEmailInput): MailMessage {
  const greeting = name ? `Hi ${name},` : "Hi,"
  const subject = `Confirm your ${env.mail.appName} account`

  const text = [
    greeting,
    "",
    `Confirm your email address to finish setting up your ${env.mail.appName} account:`,
    "",
    url,
    "",
    `This link expires in ${expiresInHours} hours.`,
    "",
    "If you did not create this account, you can ignore this email.",
  ].join("\n")

  const html = layout({
    preview: `Finish setting up your ${env.mail.appName} account.`,
    heading: "Confirm your email",
    body: `
      <p style="margin:0 0 4px 0;font-size:14px;line-height:1.65;color:${MUTED};">${escapeHtml(greeting)}</p>
      <p style="margin:0;font-size:14px;line-height:1.65;color:${MUTED};">
        Confirm this address to finish setting up your ${escapeHtml(env.mail.appName)} account.
      </p>
      ${button("Confirm email", url)}
      <p style="margin:0 0 16px 0;font-size:12px;line-height:1.6;color:${FAINT};">
        This link expires in ${expiresInHours} hours.
      </p>
      <div style="padding:14px 16px;background:${LILAC};border-radius:14px;font-size:12px;line-height:1.6;color:#4a4a55;">
        If the button does not work, copy this address into your browser:<br />
        <a href="${escapeHtml(url)}" style="color:${INK};word-break:break-all;">${escapeHtml(url)}</a>
      </div>
      <p style="margin:16px 0 0 0;font-size:12px;line-height:1.6;color:${FAINT};">
        If you did not create this account, you can ignore this email.
      </p>
    `,
  })

  return { to, subject, text, html }
}

export interface TestEmailInput {
  to: string
  transport: string
}

/** Sent by the dev-only `/api/mail/test` endpoint. */
export function testEmail({ to, transport }: TestEmailInput): MailMessage {
  const sentAt = new Date().toISOString()

  const text = [
    `This is a test message from ${env.mail.appName}.`,
    "",
    `Transport: ${transport}`,
    `Sent at:   ${sentAt}`,
    "",
    "If you can read this, your mail credentials work.",
  ].join("\n")

  const html = layout({
    preview: "Your mail credentials work.",
    heading: "Mail delivery works",
    body: `
      <p style="margin:0;font-size:14px;line-height:1.65;color:${MUTED};">
        This is a test message from ${escapeHtml(env.mail.appName)}. If you can read this, your mail credentials work.
      </p>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0 0 0;width:100%;background:${PEACH};border-radius:14px;">
        <tr>
          <td style="padding:14px 16px;font-family:Inter,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.7;color:#5a4234;">
            <strong>Transport:</strong> ${escapeHtml(transport)}<br />
            <strong>Sent at:</strong> ${escapeHtml(sentAt)}
          </td>
        </tr>
      </table>
    `,
    footer: "This message was sent by the development mail tester.",
  })

  return { to, subject: `${env.mail.appName} mail test`, text, html }
}
