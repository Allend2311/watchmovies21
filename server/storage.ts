import { randomUUID } from 'node:crypto'
import { avatarStorageConfigured, env } from './env'
import { HttpError } from './http'

const ALLOWED_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

const MAX_BYTES = 3 * 1024 * 1024

export { avatarStorageConfigured }

/**
 * Uploads an avatar data URL to Supabase Storage and returns its public URL.
 * Runs server-side only, so the storage key never reaches the browser.
 */
export async function uploadAvatar(userId: string, dataUrl: string): Promise<string> {
  if (!avatarStorageConfigured) {
    throw new HttpError(
      503,
      'Avatar storage is not configured yet. Add SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to .env.',
    )
  }

  const match = /^data:(image\/[a-z0-9.+-]+);base64,([a-z0-9+/=\s]+)$/i.exec(dataUrl)
  if (!match) throw new HttpError(400, 'That file is not a valid image.')

  const mime = match[1].toLowerCase()
  const extension = ALLOWED_TYPES[mime]
  if (!extension) throw new HttpError(415, 'Use a PNG, JPEG, WebP or GIF image.')

  const buffer = Buffer.from(match[2].replace(/\s/g, ''), 'base64')
  if (buffer.length === 0) throw new HttpError(400, 'That image is empty.')
  if (buffer.length > MAX_BYTES) throw new HttpError(413, 'Images must be 3 MB or smaller.')

  const objectPath = `${userId}/${Date.now()}-${randomUUID().slice(0, 8)}.${extension}`
  const endpoint = `${env.supabaseUrl}/storage/v1/object/${env.avatarBucket}/${objectPath}`

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apikey: env.supabaseKey,
      Authorization: `Bearer ${env.supabaseKey}`,
      'Content-Type': mime,
      'Cache-Control': 'public, max-age=31536000',
      'x-upsert': 'true',
    },
    body: new Uint8Array(buffer),
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    console.error('[supabase-storage]', response.status, detail.slice(0, 300))
    throw new HttpError(
      502,
      'Could not upload the image to Supabase Storage. Check the bucket name and its policies.',
    )
  }

  return `${env.supabaseUrl}/storage/v1/object/public/${env.avatarBucket}/${objectPath}`
}
