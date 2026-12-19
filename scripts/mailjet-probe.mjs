#!/usr/bin/env node
/**
 * Mailjet delivery probe.
 *
 * Supabase only ever shows us what the SMTP relay replied, and Mailjet's SMTP
 * relay answers `250 queued` even for accounts it will not deliver for. The
 * Send API is the only place that reports the *per-message* outcome, so this
 * script authenticates with the same key pair Supabase uses, prints the
 * account's senders, sends one real message, and then reads back the message
 * status.
 *
 * The keys never go in the repo and never need to be pasted into chat:
 *
 *   PowerShell
 *     $env:MJ_APIKEY_PUBLIC="<api key>"
 *     $env:MJ_APIKEY_PRIVATE="<secret key>"
 *     $env:MJ_FROM="kyleriego23@gmail.com"
 *     $env:MJ_TO="kakashitv19@gmail.com"
 *     node scripts/mailjet-probe.mjs
 *
 * Everything is read from the environment; this file contains no secrets.
 */

const PUBLIC_KEY = (process.env.MJ_APIKEY_PUBLIC ?? '').trim()
const PRIVATE_KEY = (process.env.MJ_APIKEY_PRIVATE ?? '').trim()
const FROM = (process.env.MJ_FROM ?? '').trim()
const TO = (process.env.MJ_TO ?? '').trim()

const API = 'https://api.mailjet.com'
const AUTH =
  'Basic ' + Buffer.from(`${PUBLIC_KEY}:${PRIVATE_KEY}`).toString('base64')

const missing = [
  ['MJ_APIKEY_PUBLIC', PUBLIC_KEY],
  ['MJ_APIKEY_PRIVATE', PRIVATE_KEY],
  ['MJ_FROM', FROM],
  ['MJ_TO', TO],
]
  .filter(([, value]) => !value)
  .map(([name]) => name)

if (missing.length > 0) {
  console.error(`Missing required environment variable(s): ${missing.join(', ')}`)
  console.error('See the usage comment at the top of this script.')
  process.exit(1)
}

if (PUBLIC_KEY.includes('@')) {
  console.warn(
    '! MJ_APIKEY_PUBLIC looks like an email address. It must be the API Key\n' +
      '  (32 hex chars), not the Mailjet login. This is the #1 cause of 535.\n',
  )
}

async function call(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: {
      Authorization: AUTH,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let json
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = null
  }
  return { status: res.status, json, text }
}

function report(label, result) {
  console.log(`\n=== ${label}: HTTP ${result.status}`)
  if (result.json) console.log(JSON.stringify(result.json, null, 2))
  else if (result.text) console.log(result.text.slice(0, 800))
  return result
}

// 1. Does this key pair authenticate at all?
const keys = await report('API key check', await call('GET', '/v3/REST/apikey?Limit=10'))
if (keys.status === 401) {
  console.error(
    '\nThis pair does not authenticate. The keys are wrong, revoked, or a\n' +
      'restricted sub-account key. Copy the API Key and Secret Key from the same\n' +
      'row at https://app.mailjet.com/account/apikeys (the secret is shown only\n' +
      'once, so create a new pair if you cannot read it).',
  )
  process.exit(2)
}
if (keys.status !== 200) {
  console.error('\nUnexpected auth response; stopping before we send anything.')
  process.exit(2)
}

// 2. Is the From address a validated, active sender on this account?
const senders = await report('Senders', await call('GET', '/v3/REST/sender?Limit=100'))
const senderRows = Array.isArray(senders.json?.Data) ? senders.json.Data : []
const match = senderRows.find(
  (row) => String(row.Email ?? '').toLowerCase() === FROM.toLowerCase(),
)
console.log(
  match
    ? `\nFrom address "${FROM}" -> Status: ${match.Status ?? 'unknown'}`
    : `\nFrom address "${FROM}" is NOT in this account's sender list.`,
)
if (senderRows.length > 0) {
  console.log('All senders:')
  for (const row of senderRows) {
    console.log(`  - ${row.Email}  Status=${row.Status ?? '?'}`)
  }
}
if (!match || String(match.Status).toLowerCase() !== 'active') {
  console.warn(
    '\n! Mailjet only sends from an Active sender. Add/validate this address at\n' +
      '  https://app.mailjet.com/account/sender before blaming delivery.',
  )
}

// 3. Send one real message. SandboxMode is intentionally off so we learn what
//    actually happens to a live message.
const sent = await report(
  'Send',
  await call('POST', '/v3.1/send', {
    Messages: [
      {
        From: { Email: FROM, Name: 'Cinéma' },
        To: [{ Email: TO }],
        Subject: `Mailjet delivery probe ${new Date().toISOString()}`,
        TextPart:
          'If you can read this, Mailjet delivered a message from your account.\n' +
          'If the app never delivers but this does, the problem is the app/SMTP path.',
        HTMLPart:
          '<p>If you can read this, <strong>Mailjet delivered a message</strong> from your account.</p>' +
          '<p>If the app never delivers but this does, the problem is the app/SMTP path.</p>',
      },
    ],
  }),
)

const error = sent.json?.Messages?.[0]
if (error?.Status === 'error') {
  console.error(
    '\nMailjet rejected the message outright:\n' +
      JSON.stringify(error.Errors ?? error, null, 2),
  )
}

// 4. Read the message back after a moment: this is where `blocked` shows up.
const messageId = error?.To?.[0]?.MessageID
if (messageId) {
  console.log(`\nMessageID ${messageId}; re-reading status in 15s...`)
  await new Promise((resolve) => setTimeout(resolve, 15000))
  const detail = await call('GET', `/v3/REST/message/${messageId}`)
  report('Message status', detail)
  const row = Array.isArray(detail.json?.Data) ? detail.json.Data[0] : null
  if (row) {
    console.log(`\nStatus=${row.Status ?? '?'}  DeliveredAt=${row.DeliveredAt ?? '-'}`)
    if (row.Status === 'blocked') {
      console.error(
        '\n"blocked" is an account/sender-level block, not a code problem.\n' +
          'Open a ticket at https://app.mailjet.com/support/ticket citing mj-0001.',
      )
    }
  }
} else {
  console.log('\nNo MessageID returned, so there is nothing to read back.')
}

console.log('\nProbe finished.')
