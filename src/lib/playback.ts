import { embedSources, type MediaType } from './tmdb'

export type PlaybackKind = 'video' | 'embed'

export interface PlaybackSource {
  id: string
  label: string
  kind: PlaybackKind
  url: string
  note?: string
}

/**
 * Builds the source list for a title.
 *
 * 1. `VITE_STREAM_URL` — a direct MP4/WebM/HLS stream, if the deployment has one.
 * 2. Third-party embeds — the existing VidSrc / 2Embed fallbacks.
 */
export function playbackSources(
  type: MediaType,
  id: number,
  season = 1,
  episode = 1,
): PlaybackSource[] {
  const sources: PlaybackSource[] = []
  const direct = (import.meta.env.VITE_STREAM_URL ?? '').trim()

  if (direct) {
    sources.push({
      id: 'direct',
      label: 'HD stream',
      kind: 'video',
      url: direct,
    })
  }

  embedSources(type, id, season, episode).forEach((source, index) => {
    sources.push({
      id: `embed-${index}`,
      label: source.label,
      kind: 'embed',
      url: source.url,
      note: 'External',
    })
  })

  return sources
}
