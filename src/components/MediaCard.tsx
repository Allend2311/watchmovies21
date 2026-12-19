import { useState, type CSSProperties } from 'react'
import { image, mediaTitle, mediaType, mediaYear, rating, type Media } from '../lib/tmdb'
import { C } from '../lib/theme'

interface Props {
  media: Media
  showType?: boolean
  onOpen: (media: Media) => void
  /** 1-based position, renders a large numeral over the poster. */
  rank?: number
  className?: string
}

export function MediaCard({ media, showType = false, onOpen, rank, className }: Props) {
  const [active, setActive] = useState(false)
  const poster = image(media.poster_path, 'w342')
  const type = mediaType(media)
  const title = mediaTitle(media)

  return (
    <button
      type="button"
      className={`group block w-full rounded-[14px] text-left outline-none ${className ?? ''}`}
      style={
        {
          '--tw-ring-color': C.ember,
          '--tw-ring-offset-color': C.bg,
        } as CSSProperties
      }
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onClick={() => onOpen(media)}
      aria-label={`${title} details`}
    >
      <div
        className="relative overflow-hidden rounded-[14px] transition-all duration-300 ease-out"
        style={{
          aspectRatio: '2 / 3',
          background: C.bgSoft,
          border: `1px solid ${active ? C.borderStrong : C.border}`,
          boxShadow: active ? '0 26px 60px -28px rgba(0,0,0,0.95)' : 'none',
          transform: active ? 'translateY(-5px)' : 'none',
        }}
      >
        {poster ? (
          <img
            src={poster}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out"
            style={{ transform: active ? 'scale(1.06)' : 'scale(1)' }}
          />
        ) : (
          <div
            className="flex h-full w-full flex-col items-center justify-center gap-2"
            style={{ color: C.dim }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="M3 9h18M8 5l2 4M14 5l2 4" />
            </svg>
            <span className="text-[9px] uppercase tracking-[0.18em]">No poster</span>
          </div>
        )}

        {/* Base grade */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(to top, rgba(5,5,7,0.88) 0%, rgba(5,5,7,0.18) 34%, rgba(5,5,7,0) 62%)',
          }}
        />

        {/* Hover wash */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: 'linear-gradient(to top, rgba(5,5,7,0.92), rgba(5,5,7,0.24) 60%, rgba(255,90,54,0.12))',
            opacity: active ? 1 : 0,
          }}
        />

        {showType && (
          <span
            className="absolute left-2 top-2 rounded-full px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.16em]"
            style={{
              background: 'rgba(8,8,10,0.6)',
              color: '#f2efe8',
              border: '1px solid rgba(255,255,255,0.16)',
              backdropFilter: 'blur(8px)',
            }}
          >
            {type === 'tv' ? 'Series' : 'Film'}
          </span>
        )}

        <span
          className="absolute right-2 top-2 flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-semibold"
          style={{
            background: 'rgba(8,8,10,0.6)',
            color: '#f2efe8',
            border: '1px solid rgba(255,255,255,0.16)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <svg width="8" height="8" viewBox="0 0 24 24" fill={C.gold}>
            <path d="m12 2 3 6.6 7 .9-5 4.9 1.2 7L12 18l-6.2 3.4L7 14.4 2 9.5l7-.9z" />
          </svg>
          {rating(media)}
        </span>

        {/* Play affordance */}
        <span
          className="pointer-events-none absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-all duration-300"
          style={{
            background: 'rgba(246,244,239,0.94)',
            color: C.bg,
            opacity: active ? 1 : 0,
            transform: `translate(-50%, -50%) scale(${active ? 1 : 0.8})`,
            boxShadow: '0 10px 30px -8px rgba(0,0,0,0.8)',
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="6,3.5 20,12 6,20.5" />
          </svg>
        </span>

        {rank !== undefined && (
          <span
            className="pointer-events-none absolute -left-0.5 bottom-0 select-none"
            style={{
              fontFamily: "'Inter Tight', sans-serif",
              fontWeight: 700,
              fontSize: rank >= 10 ? 'clamp(34px, 3.4vw, 52px)' : 'clamp(40px, 4vw, 62px)',
              lineHeight: 0.8,
              letterSpacing: '-0.08em',
              color: 'transparent',
              WebkitTextStroke: '1.6px rgba(246,244,239,0.82)',
              textShadow: '0 6px 24px rgba(0,0,0,0.65)',
              opacity: active ? 1 : 0.9,
            }}
          >
            {rank}
          </span>
        )}

        <span
          className="absolute bottom-2.5 right-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] transition-all duration-300"
          style={{ color: '#f6f4ef', opacity: active ? 1 : 0 }}
        >
          Details →
        </span>
      </div>

      <div className="mt-2.5 px-0.5">
        <h3
          className="line-clamp-2 text-[12.5px] font-medium leading-snug transition-colors duration-200 sm:text-[13.5px] 2xl:text-[15px]"
          style={{ fontFamily: "'Inter Tight', sans-serif", color: active ? C.ink : C.inkSoft }}
        >
          {title}
        </h3>
        <p className="mt-0.5 text-[10.5px] tracking-wide" style={{ color: C.faint }}>
          {mediaYear(media)}
          <span style={{ color: C.dim }}> · {type === 'tv' ? 'Series' : 'Film'}</span>
        </p>
      </div>
    </button>
  )
}
