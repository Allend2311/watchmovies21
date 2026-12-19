import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  errorMessage,
  fetchDetails,
  fetchSeason,
  formatDate,
  formatRuntime,
  image,
  mediaTitle,
  mediaType,
  mediaYear,
  pickTrailer,
  rating,
  type Details,
  type Episode,
  type Media,
  type MediaType,
} from '../lib/tmdb'
import { C } from '../lib/theme'
import { MediaCard } from './MediaCard'
import { Player } from './Player'

interface Props {
  media: Media
  autoPlay?: boolean
  trailerOnly?: boolean
  onClose: () => void
  onSelect: (media: Media) => void
}

interface Playback {
  season: number
  episode: number
  label?: string
  trailer?: boolean
}

interface Fact {
  label: string
  value: ReactNode
}

function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <span className="mb-2 block h-px w-8" style={{ background: C.ember }} />
        <h3
          className="text-[19px] md:text-[22px] 2xl:text-[26px]"
          style={{
            fontFamily: "'Inter Tight', sans-serif",
            color: C.ink,
            fontWeight: 600,
            letterSpacing: '-0.03em',
          }}
        >
          {children}
        </h3>
      </div>
      {action}
    </div>
  )
}

function Facts({ facts }: { facts: Fact[] }) {
  if (facts.length === 0) return null
  return (
    <dl className="flex flex-col">
      {facts.map(fact => (
        <div
          key={fact.label}
          className="flex items-baseline justify-between gap-4 border-b py-2.5 last:border-b-0"
          style={{ borderColor: 'rgba(255,255,255,0.06)' }}
        >
          <dt className="shrink-0 text-[9px] uppercase tracking-[0.18em]" style={{ color: C.faint }}>
            {fact.label}
          </dt>
          <dd className="text-right text-[12px] leading-snug" style={{ color: C.inkSoft }}>
            {fact.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function MetaDot() {
  return <span style={{ color: C.dim }}>•</span>
}

export function DetailModal({
  media,
  autoPlay = false,
  trailerOnly = false,
  onClose,
  onSelect,
}: Props) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const type: MediaType = mediaType(media)
  const autoPlayRef = useRef(autoPlay)
  autoPlayRef.current = autoPlay

  const [details, setDetails] = useState<Details | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [playing, setPlaying] = useState<Playback | null>(null)
  const [seasonNumber, setSeasonNumber] = useState<number | null>(null)
  const [episodes, setEpisodes] = useState<Episode[]>([])
  const [episodesLoading, setEpisodesLoading] = useState(false)
  const [episodesError, setEpisodesError] = useState<string | null>(null)

  const playingRef = useRef(playing)
  playingRef.current = playing

  useEffect(() => {
    let cancelled = false
    setDetails(null)
    setLoading(true)
    setError(null)
    setPlaying(null)
    setSeasonNumber(null)
    setEpisodes([])
    setEpisodesError(null)
    overlayRef.current?.scrollTo({ top: 0 })

    fetchDetails(type, media.id)
      .then(data => {
        if (cancelled) return
        setDetails(data)
        if (type === 'tv') {
          const firstSeason =
            data.seasons?.find(season => season.season_number > 0 && season.episode_count > 0) ??
            data.seasons?.find(season => season.season_number > 0)
          const season = firstSeason ? firstSeason.season_number : 1
          setSeasonNumber(season)
          if (autoPlayRef.current && !trailerOnly) {
            setPlaying({ season, episode: 1, label: `S${season} · E1` })
          }
        } else if (autoPlayRef.current && !trailerOnly) {
          setPlaying({ season: 0, episode: 0 })
        }
      })
      .catch(err => {
        if (!cancelled) setError(errorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [type, media.id, trailerOnly])

  useEffect(() => {
    if (type !== 'tv' || seasonNumber === null) return
    let cancelled = false
    setEpisodesLoading(true)
    setEpisodesError(null)

    fetchSeason(media.id, seasonNumber)
      .then(data => {
        if (!cancelled) setEpisodes(data.episodes ?? [])
      })
      .catch(err => {
        if (!cancelled) {
          setEpisodes([])
          setEpisodesError(errorMessage(err))
        }
      })
      .finally(() => {
        if (!cancelled) setEpisodesLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [type, media.id, seasonNumber])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (document.fullscreenElement) return
      if (playingRef.current) {
        setPlaying(null)
        return
      }
      onClose()
    }
    document.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  const info = details ?? { ...media, media_type: type }
  const title = mediaTitle(info)
  const trailer = useMemo(() => pickTrailer(details), [details])
  const poster = image(info.poster_path, 'w500')
  const backdrop = image(info.backdrop_path, 'original')

  const seasons = (details?.seasons ?? []).filter(season => season.season_number > 0)
  const director =
    type === 'movie'
      ? details?.credits?.crew.find(member => member.job === 'Director')
      : details?.created_by?.[0]
  const cast = details?.credits?.cast.slice(0, 18) ?? []
  const similar = (
    details?.recommendations?.results?.length
      ? details.recommendations.results
      : details?.similar?.results ?? []
  )
    .filter(item => item.poster_path)
    .slice(0, 12)

  const runtime = type === 'movie' ? details?.runtime : details?.episode_run_time?.[0]
  const releaseDate = details?.release_date || details?.first_air_date

  const facts: Fact[] = []
  if (director) facts.push({ label: type === 'tv' ? 'Created by' : 'Director', value: director.name })
  if (details?.status) facts.push({ label: 'Status', value: details.status })
  if (releaseDate) {
    facts.push({ label: type === 'tv' ? 'First aired' : 'Released', value: formatDate(releaseDate) })
  }
  if (type === 'tv' && details?.number_of_episodes) {
    facts.push({ label: 'Episodes', value: `${details.number_of_episodes} total` })
  }
  if (details?.networks && details.networks.length > 0) {
    facts.push({ label: 'Network', value: details.networks.map(network => network.name).join(', ') })
  }
  if (runtime) facts.push({ label: 'Runtime', value: formatRuntime(runtime) })
  facts.push({
    label: 'Rating',
    value: (
      <>
        <span style={{ color: C.gold, fontWeight: 500 }}>★ {rating(info)}</span>{' '}
        <span style={{ color: C.faint }}>({Intl.NumberFormat().format(info.vote_count ?? 0)})</span>
      </>
    ),
  })
  if (info.original_language) {
    facts.push({ label: 'Language', value: info.original_language.toUpperCase() })
  }

  const startPlayback = (playback: Playback) => {
    setPlaying(playback)
    overlayRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const playDefault = () => {
    if (type === 'movie') {
      startPlayback({ season: 0, episode: 0 })
    } else {
      startPlayback({ season: seasonNumber ?? 1, episode: 1, label: `S${seasonNumber ?? 1} · E1` })
    }
  }

  const playEpisode = (episode: Episode) => {
    startPlayback({
      season: episode.season_number,
      episode: episode.episode_number,
      label: `S${episode.season_number} · E${episode.episode_number}`,
    })
  }

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain animate-fade-in"
      style={{ background: C.bg }}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} details`}
    >
      <header
        className="sticky top-0 z-30 border-b"
        style={{
          borderColor: C.border,
          background: 'rgba(8,8,10,0.8)',
          backdropFilter: 'blur(20px) saturate(140%)',
          WebkitBackdropFilter: 'blur(20px) saturate(140%)',
        }}
      >
        <div className="cinema-shell mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 md:h-[72px] md:px-8 2xl:max-w-[1800px] 2xl:px-12">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 text-[12px] font-medium transition-colors"
            style={{ color: C.muted }}
            onMouseEnter={event => (event.currentTarget.style.color = C.ink)}
            onMouseLeave={event => (event.currentTarget.style.color = C.muted)}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
            Back
          </button>
          <span
            className="truncate text-[12px]"
            style={{ color: C.faint, fontFamily: "'Inter Tight', sans-serif" }}
          >
            {title}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors"
            style={{ color: C.muted, border: `1px solid ${C.border}`, background: 'rgba(255,255,255,0.04)' }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </header>

      {playing ? (
        <div className="relative isolate overflow-hidden">
          <div className="pointer-events-none absolute inset-0">
            {backdrop && (
              <img
                src={backdrop}
                alt=""
                aria-hidden="true"
                className="h-full w-full scale-110 object-cover blur-3xl"
                style={{ opacity: 0.18 }}
              />
            )}
            <div
              className="absolute inset-0"
              style={{ background: 'linear-gradient(to bottom, rgba(8,8,10,0.55), #08080a 70%)' }}
            />
          </div>

          <div className="cinema-shell relative mx-auto max-w-[1200px] px-5 pb-4 pt-6 md:px-8 md:pt-8 2xl:max-w-[1400px] 2xl:px-12">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4 animate-fade-up">
              <div className="min-w-0">
                <p className="mb-1.5 text-[9px] font-semibold uppercase tracking-[0.28em]" style={{ color: C.ember }}>
                  Now playing
                </p>
                <div className="flex flex-wrap items-baseline gap-3">
                  <h1
                    className="truncate"
                    style={{
                      fontFamily: "'Inter Tight', sans-serif",
                      fontWeight: 600,
                      fontSize: 'clamp(1.5rem, 3vw, 2.5rem)',
                      color: C.ink,
                      letterSpacing: '-0.04em',
                    }}
                  >
                    {title}
                  </h1>
                  {playing.label && (
                    <span
                      className="rounded-full px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.16em]"
                      style={{ color: C.muted, background: 'rgba(255,255,255,0.05)', border: `1px solid ${C.border}` }}
                    >
                      {playing.label}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPlaying(null)}
                className="shrink-0 rounded-full px-3.5 py-2 text-[11px] transition-colors"
                style={{ color: C.muted, background: 'rgba(255,255,255,0.04)', border: `1px solid ${C.border}` }}
              >
                All details
              </button>
            </div>

            <div className="animate-fade-up">
              <Player
                type={type}
                id={media.id}
                title={title}
                season={playing.season || 1}
                episode={playing.episode || 1}
                episodeLabel={playing.label}
                trailerKey={trailer?.key}
                poster={image(info.poster_path, 'w500')}
                backdrop={image(info.backdrop_path, 'w1280')}
                initialMode={playing.trailer ? 'trailer' : 'stream'}
                onClose={() => setPlaying(null)}
              />
            </div>
          </div>
        </div>
      ) : (
        <section className="relative overflow-hidden">
          <div className="absolute inset-0">
            {backdrop ? (
              <img
                src={backdrop}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover object-[50%_18%]"
              />
            ) : poster ? (
              <img src={poster} alt="" aria-hidden="true" className="h-full w-full object-cover blur-2xl" />
            ) : null}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(8,8,10,0.96) 8%, rgba(8,8,10,0.72) 42%, rgba(8,8,10,0.45) 72%, rgba(8,8,10,0.82) 100%)',
              }}
            />
            <div
              className="absolute inset-0"
              style={{ background: 'linear-gradient(to top, #08080a 1%, rgba(8,8,10,0.35) 42%, transparent 80%)' }}
            />
          </div>

          <div className="cinema-shell relative mx-auto flex max-w-[1200px] flex-col gap-7 px-5 pb-8 pt-6 md:flex-row md:items-end md:gap-10 md:px-8 md:pb-12 md:pt-16 2xl:max-w-[1600px] 2xl:px-12 2xl:pt-24">
            {poster && (
              <div className="hidden shrink-0 md:block">
                <div
                  className="w-36 overflow-hidden rounded-2xl p-1 lg:w-44 2xl:w-52"
                  style={{
                    background: 'linear-gradient(150deg, rgba(255,255,255,0.24), rgba(255,255,255,0.03))',
                    border: `1px solid ${C.borderStrong}`,
                    boxShadow: C.shadow,
                  }}
                >
                  <img src={poster} alt={title} className="w-full rounded-[12px] object-cover" />
                </div>
              </div>
            )}

            <div className="min-w-0 flex-1 animate-fade-up">
              <div className="mb-4 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[11.5px]" style={{ color: C.muted }}>
                <span
                  className="rounded-full px-2.5 py-1 text-[8.5px] font-semibold uppercase tracking-[0.18em]"
                  style={{ background: C.ember, color: '#0a0a0c' }}
                >
                  {type === 'tv' ? 'Series' : 'Film'}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold" style={{ color: C.ink }}>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill={C.gold}>
                    <path d="m12 2 3 6.6 7 .9-5 4.9 1.2 7L12 18l-6.2 3.4L7 14.4 2 9.5l7-.9z" />
                  </svg>
                  {rating(info)}
                </span>
                <MetaDot />
                <span>{mediaYear(info)}</span>
                {runtime ? (
                  <>
                    <MetaDot />
                    <span>{formatRuntime(runtime)}</span>
                  </>
                ) : null}
                {type === 'tv' && details?.number_of_seasons ? (
                  <>
                    <MetaDot />
                    <span>
                      {details.number_of_seasons} season{details.number_of_seasons > 1 ? 's' : ''}
                    </span>
                  </>
                ) : null}
                {info.original_language && (
                  <>
                    <MetaDot />
                    <span className="uppercase">{info.original_language}</span>
                  </>
                )}
              </div>

              <h1
                className="text-balance mb-3"
                style={{
                  fontFamily: "'Inter Tight', sans-serif",
                  fontSize: 'clamp(2rem, 5vw, 4.4rem)',
                  fontWeight: 600,
                  color: C.ink,
                  letterSpacing: '-0.05em',
                  lineHeight: 0.98,
                }}
              >
                {title}
              </h1>

              {details?.tagline && (
                <p
                  className="mb-4 max-w-2xl text-[17px] italic md:text-[20px]"
                  style={{ fontFamily: "'Instrument Serif', serif", color: C.muted }}
                >
                  “{details.tagline}”
                </p>
              )}

              <div className="mb-6 flex flex-wrap gap-1.5">
                {(details?.genres ?? []).map(genre => (
                  <span
                    key={genre.id}
                    className="rounded-full px-2.5 py-1 text-[9px] uppercase tracking-[0.14em]"
                    style={{
                      color: C.muted,
                      background: 'rgba(255,255,255,0.04)',
                      border: `1px solid ${C.border}`,
                    }}
                  >
                    {genre.name}
                  </span>
                ))}
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                {!trailerOnly && (
                  <button
                    type="button"
                    onClick={playDefault}
                    className="inline-flex items-center justify-center gap-2.5 rounded-full px-6 py-3.5 text-[13px] font-semibold transition-transform duration-200 hover:scale-[1.02] active:scale-[0.99]"
                    style={{
                      background: C.ink,
                      color: C.bg,
                      boxShadow: '0 18px 44px -18px rgba(0,0,0,0.9)',
                    }}
                  >
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="6,3.5 20,12 6,20.5" />
                    </svg>
                    {type === 'tv' ? 'Play first episode' : 'Watch now'}
                  </button>
                )}

                {trailer && (
                  <button
                    type="button"
                    onClick={() => startPlayback({ season: 0, episode: 0, trailer: true })}
                    className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-3.5 text-[13px] font-medium transition-colors"
                    style={{
                      background: 'rgba(255,255,255,0.08)',
                      color: C.ink,
                      border: `1px solid ${C.borderStrong}`,
                      backdropFilter: 'blur(12px)',
                    }}
                    onMouseEnter={event => (event.currentTarget.style.background = 'rgba(255,255,255,0.14)')}
                    onMouseLeave={event => (event.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="2" y="5" width="20" height="14" rx="2" />
                      <path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" />
                    </svg>
                    Trailer
                  </button>
                )}
              </div>
              {trailerOnly && !trailer && (
                <p className="mt-3 text-[11px]" style={{ color: C.faint }}>
                  No trailer is currently listed for this title.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      <div className="cinema-shell mx-auto max-w-[1200px] px-5 pb-24 md:px-8 md:pb-16 2xl:max-w-[1600px] 2xl:px-12">
        {loading && (
          <div className="flex flex-col items-center gap-3 py-16">
            <span
              className="inline-block h-6 w-6 rounded-full"
              style={{
                border: '2px solid rgba(255,255,255,0.14)',
                borderTopColor: C.ember,
                animation: 'spin 0.8s linear infinite',
              }}
            />
            <span className="text-[9px] uppercase tracking-[0.24em]" style={{ color: C.faint }}>
              Loading details
            </span>
          </div>
        )}

        {error && (
          <div
            className="mt-4 rounded-xl px-4 py-3 text-[12px]"
            style={{ background: C.dangerSoft, border: `1px solid ${C.dangerBorder}`, color: C.danger }}
          >
            {error}
          </div>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-1 gap-10 pt-6 md:pt-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-14">
            <div className="min-w-0">
              <p className="mb-8 max-w-2xl text-[14.5px] leading-relaxed 2xl:text-[16px]" style={{ color: C.muted }}>
                {info.overview || 'No synopsis available yet.'}
              </p>

              <div className="mb-10 lg:hidden">
                <div
                  className="rounded-2xl p-5"
                  style={{ background: C.surface, border: `1px solid ${C.border}` }}
                >
                  <Facts facts={facts} />
                </div>
              </div>

              {type === 'tv' && (
                <div className="mb-12">
                  <SectionTitle
                    action={
                      seasons.length > 0 ? (
                        <select
                          value={seasonNumber ?? 1}
                          onChange={event => setSeasonNumber(Number(event.target.value))}
                          className="rounded-full px-3 py-2 text-[11px] outline-none"
                          style={{
                            background: 'rgba(255,255,255,0.04)',
                            color: C.ink,
                            border: `1px solid ${C.borderStrong}`,
                          }}
                        >
                          {seasons.map(season => (
                            <option key={season.id} value={season.season_number} style={{ background: C.surface }}>
                              {season.name} ({season.episode_count})
                            </option>
                          ))}
                        </select>
                      ) : undefined
                    }
                  >
                    Episodes
                  </SectionTitle>

                  {episodesLoading && (
                    <div className="space-y-2">
                      {Array.from({ length: 3 }).map((_, index) => (
                        <div key={index} className="skeleton rounded-xl" style={{ height: 84 }} />
                      ))}
                    </div>
                  )}

                  {!episodesLoading && episodesError && (
                    <p className="text-sm" style={{ color: C.danger }}>
                      {episodesError}
                    </p>
                  )}

                  {!episodesLoading && !episodesError && (
                    <div className="max-h-[480px] space-y-1 overflow-y-auto pr-1">
                      {episodes.map(episode => {
                        const activePlayback =
                          playing?.season === episode.season_number &&
                          playing?.episode === episode.episode_number
                        return (
                          <button
                            key={episode.id}
                            type="button"
                            onClick={() => playEpisode(episode)}
                            className="group flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors"
                            style={{
                              border: `1px solid ${activePlayback ? 'rgba(255,90,54,0.35)' : 'transparent'}`,
                              background: activePlayback ? 'rgba(255,90,54,0.08)' : 'transparent',
                            }}
                            onMouseEnter={event => {
                              if (activePlayback) return
                              event.currentTarget.style.background = C.surface
                              event.currentTarget.style.borderColor = C.border
                            }}
                            onMouseLeave={event => {
                              if (activePlayback) return
                              event.currentTarget.style.background = 'transparent'
                              event.currentTarget.style.borderColor = 'transparent'
                            }}
                          >
                            <div
                              className="relative shrink-0 overflow-hidden rounded-lg"
                              style={{ width: 112, aspectRatio: '16 / 9', background: C.bgSoft }}
                            >
                              {image(episode.still_path, 'w300') && (
                                <img
                                  src={image(episode.still_path, 'w300')!}
                                  alt=""
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              )}
                              <span
                                className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100"
                                style={{ background: 'rgba(5,5,7,0.55)' }}
                              >
                                <span
                                  className="flex h-7 w-7 items-center justify-center rounded-full"
                                  style={{ background: C.ink, color: C.bg }}
                                >
                                  <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
                                    <polygon points="6,3.5 20,12 6,20.5" />
                                  </svg>
                                </span>
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline gap-2">
                                <span
                                  className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold"
                                  style={{ color: C.ember, background: C.emberSoft }}
                                >
                                  E{episode.episode_number}
                                </span>
                                <span className="truncate text-[13px] font-medium" style={{ color: C.ink }}>
                                  {episode.name}
                                </span>
                              </div>
                              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed" style={{ color: C.faint }}>
                                {episode.air_date ? `${formatDate(episode.air_date)} · ` : ''}
                                {episode.runtime ? `${episode.runtime} min · ` : ''}
                                {episode.overview || 'No description.'}
                              </p>
                            </div>
                            <svg
                              className="hidden shrink-0 text-current sm:block"
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              style={{ color: C.dim }}
                            >
                              <path d="M9 5l7 7-7 7" />
                            </svg>
                          </button>
                        )
                      })}

                      {episodes.length === 0 && (
                        <p className="text-sm" style={{ color: C.faint }}>
                          No episodes listed for this season.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {cast.length > 0 && (
                <div className="mb-12">
                  <SectionTitle>Cast</SectionTitle>
                  <div className="scrollbar-hide flex gap-4 overflow-x-auto pb-2">
                    {cast.map(member => (
                      <div key={member.id} className="w-[84px] shrink-0 sm:w-24">
                        <div
                          className="mb-2 overflow-hidden rounded-xl"
                          style={{ aspectRatio: '2 / 3', background: C.bgSoft, border: `1px solid ${C.border}` }}
                        >
                          {image(member.profile_path, 'w185') ? (
                            <img
                              src={image(member.profile_path, 'w185')!}
                              alt={member.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div
                              className="flex h-full w-full items-center justify-center text-xl"
                              style={{ color: C.dim }}
                            >
                              {member.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <p className="text-[11px] font-medium leading-tight" style={{ color: C.ink }}>
                          {member.name}
                        </p>
                        {member.character && (
                          <p className="mt-0.5 line-clamp-2 text-[10px] leading-tight" style={{ color: C.faint }}>
                            {member.character}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {similar.length > 0 && (
                <div>
                  <SectionTitle>More like this</SectionTitle>
                  <div
                    className="grid gap-x-3.5 gap-y-6"
                    style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(clamp(124px, 9vw, 210px), 1fr))' }}
                  >
                    {similar.map(item => (
                      <MediaCard key={`${mediaType(item)}:${item.id}`} media={item} onOpen={onSelect} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside className="hidden lg:block">
              <div
                className="sticky top-24 rounded-2xl p-5"
                style={{ background: C.surface, border: `1px solid ${C.border}` }}
              >
                <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.24em]" style={{ color: C.faint }}>
                  Details
                </p>
                <Facts facts={facts} />
              </div>
            </aside>
          </div>
        )}

        <p className="mt-14 text-[9px] uppercase tracking-[0.18em]" style={{ color: C.dim }}>
          {trailerOnly
            ? 'Film details from TMDB · Trailer availability varies'
            : 'Metadata from TMDB · Playback via third-party providers'}
        </p>
      </div>
    </div>
  )
}
