import { useEffect, useMemo, useState } from 'react'
import { playbackSources } from '../lib/playback'
import { trailerUrl, type MediaType } from '../lib/tmdb'
import { C } from '../lib/theme'
import { VideoPlayer } from './VideoPlayer'

interface Props {
  type: MediaType
  id: number
  title: string
  season?: number
  episode?: number
  episodeLabel?: string
  trailerKey?: string | null
  poster?: string | null
  backdrop?: string | null
  initialMode?: 'stream' | 'trailer'
  onClose: () => void
}

export function Player({
  type,
  id,
  title,
  season = 1,
  episode = 1,
  episodeLabel,
  trailerKey,
  poster,
  backdrop,
  initialMode = 'stream',
  onClose,
}: Props) {
  const sources = useMemo(() => {
    const list = playbackSources(type, id, season, episode)
    if (trailerKey) {
      list.push({
        id: 'trailer',
        label: 'Trailer',
        kind: 'embed',
        url: trailerUrl(trailerKey),
        note: 'YouTube',
      })
    }
    return list
  }, [type, id, season, episode, trailerKey])

  const initialId = initialMode === 'trailer' && trailerKey ? 'trailer' : sources[0]?.id ?? ''
  const [activeId, setActiveId] = useState(initialId)

  useEffect(() => {
    setActiveId(initialMode === 'trailer' && trailerKey ? 'trailer' : sources[0]?.id ?? '')
  }, [initialMode, trailerKey, sources])

  const active = sources.find(source => source.id === activeId) ?? sources[0]
  const subtitle = episodeLabel ?? (type === 'tv' ? 'Series' : 'Film')
  const artwork = backdrop ?? poster ?? null

  return (
    <div className="w-full">
      <div
        className="rounded-[22px] p-1.5"
        style={{
          background:
            'linear-gradient(150deg, rgba(255,255,255,0.14), rgba(255,255,255,0.02) 40%, rgba(255,255,255,0.06))',
          border: `1px solid ${C.border}`,
          boxShadow: C.shadow,
        }}
      >
        <div className="overflow-hidden rounded-[16px]" style={{ background: '#000000' }}>
          {active?.kind === 'video' ? (
            <VideoPlayer
              key={`${type}:${id}:${season}:${episode}`}
              src={active.url}
              poster={artwork}
              title={title}
              subtitle={subtitle}
              badge={active.note}
              autoPlay
              onClose={onClose}
            />
          ) : (
            <div className="relative" style={{ aspectRatio: '16 / 9', background: '#000000' }}>
              <iframe
                key={active?.url}
                src={active?.url}
                title={`${title}${episodeLabel ? ` ${episodeLabel}` : ''}`}
                allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                allowFullScreen
                referrerPolicy="origin"
                className="absolute inset-0 h-full w-full"
                style={{ border: 0 }}
              />
              <div
                className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4"
                style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.7), transparent)' }}
              >
                <div className="min-w-0">
                  <p
                    className="mb-0.5 text-[8px] font-semibold uppercase tracking-[0.2em]"
                    style={{ color: C.ember }}
                  >
                    {active?.note ?? 'Embed'}
                  </p>
                  <p className="truncate text-[13px] font-medium text-white">{title}</p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close player"
                  className="pointer-events-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
                  style={{
                    background: 'rgba(0,0,0,0.45)',
                    border: '1px solid rgba(255,255,255,0.22)',
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Source switcher */}
      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[9px] uppercase tracking-[0.2em]" style={{ color: C.faint }}>
          Source
        </span>

        {sources.map(source => {
          const isActive = source.id === active?.id
          return (
            <button
              key={source.id}
              type="button"
              onClick={() => setActiveId(source.id)}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] transition-colors"
              style={{
                background: isActive ? C.ink : 'rgba(255,255,255,0.03)',
                color: isActive ? C.bg : C.muted,
                border: `1px solid ${isActive ? C.ink : C.border}`,
                fontWeight: isActive ? 600 : 400,
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: isActive ? C.ember : C.dim }}
              />
              {source.label}
            </button>
          )
        })}

        <div className="flex-1" />

        {active?.kind === 'video' && (
          <span
            className="hidden rounded-full px-2.5 py-1.5 text-[9px] uppercase tracking-[0.16em] lg:inline"
            style={{ color: C.dim, border: `1px solid ${C.border}` }}
          >
            Space · play · ← → seek · M mute · F full
          </span>
        )}

        <a
          href={active?.url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full px-3 py-1.5 text-[11px] transition-colors"
          style={{ color: C.muted, border: `1px solid ${C.border}`, background: 'rgba(255,255,255,0.03)' }}
        >
          Open ↗
        </a>

        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3.5 py-1.5 text-[11px] font-medium transition-colors"
          style={{ color: C.ink, border: `1px solid ${C.borderStrong}`, background: C.surface }}
        >
          Stop
        </button>
      </div>

      <p className="mt-2.5 text-[10px] leading-relaxed" style={{ color: C.dim }}>
        {active?.kind === 'video'
          ? 'Native playback. If the stream stalls, switch source or reload.'
          : 'Playback is provided by third-party embeds. If a source does not load, try another one or open it in a new tab.'}
      </p>
    </div>
  )
}
