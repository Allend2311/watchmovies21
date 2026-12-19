import {
  genreNames,
  image,
  mediaTitle,
  mediaType,
  mediaYear,
  rating,
  type GenreGroup,
  type Media,
} from '../lib/tmdb'
import { C } from '../lib/theme'

interface Props {
  media: Media
  genres: GenreGroup | null
  onDetails: (media: Media) => void
  onPlay: (media: Media) => void
}

export function Hero({ media, genres, onDetails, onPlay }: Props) {
  const backdrop = image(media.backdrop_path, 'original')
  const poster = image(media.poster_path, 'w500')
  const type = mediaType(media)
  const tags = genreNames(media.genre_ids, genres).slice(0, 3)
  const title = mediaTitle(media)
  const artwork = backdrop ?? poster

  return (
    <section className="relative isolate overflow-hidden" style={{ background: C.bg }}>
      {/* Artwork */}
      <div className="absolute inset-0">
        {artwork && (
          <img
            src={artwork}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover object-[50%_22%]"
            style={{ filter: 'saturate(1.05) contrast(1.02)' }}
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #08080a 6%, rgba(8,8,10,0.86) 38%, rgba(8,8,10,0.35) 68%, rgba(8,8,10,0.72) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to top, #08080a 2%, rgba(8,8,10,0.55) 32%, transparent 68%)',
          }}
        />
        <div
          className="absolute inset-x-0 top-0 h-40"
          style={{ background: 'linear-gradient(to bottom, rgba(8,8,10,0.85), transparent)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-32 left-1/3 h-[420px] w-[620px] rounded-full"
          style={{
            background: 'radial-gradient(closest-side, rgba(255,90,54,0.16), transparent)',
            filter: 'blur(10px)',
          }}
        />
      </div>

      <div className="cinema-shell relative mx-auto max-w-[1400px] px-5 pb-14 pt-28 md:px-8 md:pb-20 md:pt-40 2xl:max-w-[1800px] 2xl:px-12">
        <div className="grid items-end gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="animate-fade-up">
            <div className="mb-5 flex items-center gap-2.5">
              <span
                className="pulse-dot h-1.5 w-1.5 rounded-full"
                style={{ background: C.ember }}
              />
              <span
                className="text-[9.5px] font-semibold uppercase tracking-[0.3em]"
                style={{ color: C.muted }}
              >
                Featured this week
              </span>
            </div>

            <h1
              className="text-balance mb-5"
              style={{
                fontFamily: "'Inter Tight', sans-serif",
                fontSize: 'clamp(2.6rem, 5.6vw, 5.6rem)',
                fontWeight: 600,
                color: C.ink,
                letterSpacing: '-0.05em',
                lineHeight: 0.94,
                textShadow: '0 20px 60px rgba(0,0,0,0.4)',
              }}
            >
              {title}
            </h1>

            <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11.5px]">
              <span
                className="rounded-full px-2.5 py-1 text-[8.5px] font-semibold uppercase tracking-[0.18em]"
                style={{ background: 'rgba(255,255,255,0.1)', color: C.ink, border: `1px solid ${C.border}` }}
              >
                {type === 'tv' ? 'Series' : 'Film'}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: C.ink }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill={C.gold}>
                  <path d="m12 2 3 6.6 7 .9-5 4.9 1.2 7L12 18l-6.2 3.4L7 14.4 2 9.5l7-.9z" />
                </svg>
                {rating(media)}
                <span className="font-normal" style={{ color: C.faint }}>
                  ({Intl.NumberFormat().format(media.vote_count ?? 0)})
                </span>
              </span>
              <span style={{ color: C.dim }}>•</span>
              <span style={{ color: C.muted }}>{mediaYear(media)}</span>
              {tags.length > 0 && (
                <>
                  <span style={{ color: C.dim }}>•</span>
                  <span style={{ color: C.muted }}>{tags.join(' / ')}</span>
                </>
              )}
            </div>

            <p
              className="mb-8 line-clamp-3 max-w-xl text-[14px] leading-relaxed 2xl:max-w-2xl 2xl:text-[16px]"
              style={{ color: C.muted }}
            >
              {media.overview}
            </p>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => onPlay(media)}
                data-focus-primary="true"
                className="inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-[13px] font-semibold transition-transform duration-200 hover:scale-[1.02] active:scale-[0.99]"
                style={{
                  background: C.ink,
                  color: C.bg,
                  boxShadow: '0 18px 44px -18px rgba(0,0,0,0.9)',
                }}
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="6,3.5 20,12 6,20.5" />
                </svg>
                Watch now
              </button>

              <button
                type="button"
                onClick={() => onDetails(media)}
                className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[13px] font-medium transition-colors duration-200"
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  color: C.ink,
                  border: `1px solid ${C.borderStrong}`,
                  backdropFilter: 'blur(12px)',
                }}
                onMouseEnter={event => (event.currentTarget.style.background = 'rgba(255,255,255,0.14)')}
                onMouseLeave={event => (event.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 11v5M12 8h.01" />
                </svg>
                More info
              </button>
            </div>
          </div>

          {/* Floating poster */}
          <div className="hidden justify-end lg:flex">
            {poster && (
              <button
                type="button"
                onClick={() => onDetails(media)}
                className="group relative block w-[220px] shrink-0 text-left transition-transform duration-500 hover:-translate-y-1.5 xl:w-[260px] 2xl:w-[300px]"
                aria-label={`${title} details`}
              >
                <span
                  className="pointer-events-none absolute -inset-6 rounded-[32px]"
                  style={{
                    background: 'radial-gradient(closest-side, rgba(255,90,54,0.22), transparent 72%)',
                    filter: 'blur(12px)',
                  }}
                />
                <span
                  className="relative block overflow-hidden rounded-[18px] p-1"
                  style={{
                    background: 'linear-gradient(150deg, rgba(255,255,255,0.26), rgba(255,255,255,0.04))',
                    border: `1px solid ${C.borderStrong}`,
                    boxShadow: C.shadow,
                  }}
                >
                  <span className="block overflow-hidden rounded-[13px]" style={{ aspectRatio: '2 / 3' }}>
                    <img
                      src={poster}
                      alt={title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  </span>
                  <span
                    className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-2 rounded-full px-3 py-1.5"
                    style={{
                      background: 'rgba(8,8,10,0.72)',
                      border: '1px solid rgba(255,255,255,0.14)',
                      backdropFilter: 'blur(10px)',
                    }}
                  >
                    <span className="text-[8.5px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.muted }}>
                      Now featured
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold" style={{ color: C.ink }}>
                      <svg width="8" height="8" viewBox="0 0 24 24" fill={C.gold}>
                        <path d="m12 2 3 6.6 7 .9-5 4.9 1.2 7L12 18l-6.2 3.4L7 14.4 2 9.5l7-.9z" />
                      </svg>
                      {rating(media)}
                    </span>
                  </span>
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
