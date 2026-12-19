import type { Handler } from '@netlify/functions'
import { Readable } from 'node:stream'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { handleApi } from '../../server/api'

/**
 * Netlify Function entry point for the account API.
 *
 * `server/api.ts` is written against Node's `IncomingMessage`/`ServerResponse`
 * so it can run inside the Vite dev server. This adapter translates Netlify's
 * event/response shape into those objects, which keeps one implementation for
 * both environments.
 */

function toHeaders(event: Parameters<Handler>[0]): IncomingMessage['headers'] {
  const headers: Record<string, string> = {}

  for (const [key, value] of Object.entries(event.headers)) {
    if (value != null) headers[key.toLowerCase()] = String(value)
  }

  if (event.multiValueHeaders) {
    for (const [key, values] of Object.entries(event.multiValueHeaders)) {
      if (Array.isArray(values) && values.length > 0) {
        headers[key.toLowerCase()] = values.join(', ')
      }
    }
  }

  return headers
}

function createRequest(event: Parameters<Handler>[0]): IncomingMessage {
  const body = event.body
    ? Buffer.from(event.body, event.isBase64Encoded ? 'base64' : 'utf8')
    : Buffer.alloc(0)

  const stream = Readable.from(body.length > 0 ? [body] : [])
  const req = stream as unknown as IncomingMessage

  const url = event.rawUrl ? new URL(event.rawUrl) : null
  const search = url?.search ?? ''

  req.method = event.httpMethod
  req.url = `${url?.pathname ?? event.path}${search}`
  req.headers = toHeaders(event)
  // `clientKey()` reads the socket only when X-Forwarded-For is missing.
  Object.assign(req, {
    socket: { remoteAddress: event.headers['x-nf-client-connection-ip'] ?? 'unknown' },
  })

  return req
}

interface CapturedResponse {
  res: ServerResponse
  result: () => {
    statusCode: number
    headers: Record<string, string>
    multiValueHeaders: Record<string, string[]>
    body: string
    isBase64Encoded: false
  }
}

function createResponse(): CapturedResponse {
  const headers = new Map<string, string | string[]>()
  const chunks: Buffer[] = []
  let statusCode = 200

  const res = {
    get statusCode() {
      return statusCode
    },
    set statusCode(value: number) {
      statusCode = value
    },
    setHeader(name: string, value: string | string[] | number) {
      headers.set(name.toLowerCase(), Array.isArray(value) ? value : String(value))
    },
    getHeader(name: string) {
      return headers.get(name.toLowerCase())
    },
    removeHeader(name: string) {
      headers.delete(name.toLowerCase())
    },
    end(chunk?: unknown) {
      if (typeof chunk === 'string' || Buffer.isBuffer(chunk)) chunks.push(Buffer.from(chunk))
    },
  } as unknown as ServerResponse

  return {
    res,
    result: () => {
      const flat: Record<string, string> = {}
      const multi: Record<string, string[]> = {}

      for (const [name, value] of headers) {
        // Netlify only keeps repeated headers (e.g. Set-Cookie) in multiValueHeaders.
        if (Array.isArray(value)) multi[name] = value
        else flat[name] = value
      }

      return {
        statusCode,
        headers: flat,
        multiValueHeaders: multi,
        body: Buffer.concat(chunks).toString('utf8'),
        isBase64Encoded: false,
      }
    },
  }
}

export const handler: Handler = async (event, context) => {
  // Let in-flight Prisma queries finish; a reused container keeps the pool warm.
  context.callbackWaitsForEmptyEventLoop = false

  const { res, result } = createResponse()

  try {
    await handleApi(createRequest(event), res)
  } catch (error) {
    console.error('[api] unhandled', error)
    res.statusCode = 500
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ error: 'Something went wrong. Please try again.' }))
  }

  return result()
}
