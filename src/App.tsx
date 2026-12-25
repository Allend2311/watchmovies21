import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react"
import { ConnectTmdb } from "./components/ConnectTmdb"
import { DetailModal } from "./components/DetailModal"
import { Hero } from "./components/Hero"
import { InstallApp } from "./components/InstallApp"
import { LandingPage } from "./components/LandingPage"
import { MediaCard } from "./components/MediaCard"
import {
  useAnimeSpotlight,
  useCatalog,
  useDebouncedValue,
  useTmdbCredentials,
} from "./lib/hooks"
import {
  errorMessage,
  fetchGenres,
  fetchHero,
  genresForKind,
  type GenreGroup,
  type GenreSelection,
  type Media,
  type MediaKind,
  type SortKey,
} from "./lib/tmdb"
import { isNativeApp } from "./lib/platform"
import { C } from "./lib/theme"

const KINDS: { value: MediaKind; label: string }[] = [
  { value: "all", label: "Discover" },
  { value: "movie", label: "Films" },
  { value: "tv", label: "Series" },
  { value: "anime", label: "Anime" },
]

const SORTS: { value: SortKey; label: string }[] = [
  { value: "popular", label: "Popular" },
  { value: "top_rated", label: "Top rated" },
  { value: "newest", label: "Newest" },
]

function kindIcon(kind: MediaKind) {
  if (kind === "movie") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" />
      </svg>
    )
  }
  if (kind === "tv") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </svg>
    )
  }
  if (kind === "anime") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="m12 3 2.4 5.4L20 10l-5.6 1.6L12 17l-2.4-5.4L4 10l5.6-1.6z" />
      </svg>
    )
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21M5.6 5.6l2.5 2.5M15.9 15.9l2.5 2.5M18.4 5.6l-2.5 2.5M8.1 15.9l-2.5 2.5" />
    </svg>
  )
}

function SearchIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="11" cy="11" r="7.5" />
      <path d="m21 21-4.6-4.6" />
    </svg>
  )
}

function PlayMark({ size = 11 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <polygon points="6,3.5 20,12 6,20.5" />
    </svg>
  )
}

function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex shrink-0 items-center gap-2.5"
      aria-label="Cinéma home"
    >
      <span
        className="flex h-8 w-8 items-center justify-center rounded-[10px]"
        style={{ background: C.ink, color: C.bg }}
      >
        <PlayMark size={11} />
      </span>
      <span
        className="text-[18px] tracking-tight 2xl:text-xl"
        style={{
          fontFamily: "'Inter Tight', sans-serif",
          fontWeight: 600,
          color: C.ink,
        }}
      >
        cinéma<span style={{ color: C.ember }}>.</span>
      </span>
    </button>
  )
}

function shouldShowApp(): boolean {
  const params = new URLSearchParams(window.location.search)
  const hash = window.location.hash
  return (
    isNativeApp() ||
    params.has("app") ||
    hash.includes("verify=") ||
    hash.includes("access_token=")
  )
}

export default function App() {
  const [view, setView] = useState<"landing" | "app">(() =>
    shouldShowApp() ? "app" : "landing",
  )

  useEffect(() => {
    const onPopState = () => setView(shouldShowApp() ? "app" : "landing")
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [])

  useEffect(() => {
    if (!isNativeApp() || view !== "app") return

    const focusFirstControl = () => {
      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>(
          "[data-focus-primary], button, input, select, [tabindex]:not([tabindex='-1'])",
        ),
      )
      const target = candidates.find(
        element =>
          element.offsetParent !== null &&
          !element.hasAttribute("disabled") &&
          element.getAttribute("aria-hidden") !== "true",
      )
      target?.focus({ preventScroll: true })
    }

    const frame = requestAnimationFrame(focusFirstControl)
    return () => cancelAnimationFrame(frame)
  }, [view])

  const openApp = () => {
    const url = new URL(window.location.href)
    window.history.pushState({}, "", `${url.pathname}?app${url.hash}`)
    setView("app")
    window.scrollTo(0, 0)
  }

  const openDownload = () => {
    const url = new URL(window.location.href)
    url.searchParams.delete("app")
    window.history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`)
    setView("landing")
    window.scrollTo(0, 0)
  }

  if (view === "landing" && !isNativeApp()) {
    return <LandingPage onOpenApp={openApp} />
  }

  return <Catalogue onOpenDownload={openDownload} />
}

function SectionHeading({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string
  title: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4 md:mb-5">
      <div>
        <p className="mb-1.5 text-[9px] font-semibold uppercase tracking-[0.28em]" style={{ color: C.faint }}>
          {eyebrow}
        </p>
        <h2
          className="text-[22px] md:text-[26px] 2xl:text-[32px]"
          style={{
            fontFamily: "'Inter Tight', sans-serif",
            fontWeight: 600,
            color: C.ink,
            letterSpacing: "-0.04em",
            lineHeight: 1.05,
          }}
        >
          {title}
        </h2>
      </div>
      {action}
    </div>
  )
}

function Rail({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  const scroll = (direction: number) => {
    const node = ref.current
    if (!node) return
    node.scrollBy({ left: direction * node.clientWidth * 0.82, behavior: "smooth" })
  }

  return (
    <div className="group/rail relative">
      <div
        ref={ref}
        className="rail scrollbar-hide -mx-5 flex gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0"
      >
        {children}
      </div>

      {[-1, 1].map(direction => (
        <button
          key={direction}
          type="button"
          onClick={() => scroll(direction)}
          aria-label={direction < 0 ? "Scroll left" : "Scroll right"}
          className={`absolute top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full opacity-0 transition-opacity duration-200 group-hover/rail:opacity-100 focus:opacity-100 focus-visible:opacity-100 lg:flex ${
            direction < 0 ? "-left-3" : "-right-3"
          }`}
          style={{
            background: "rgba(16,16,20,0.86)",
            border: `1px solid ${C.borderStrong}`,
            color: C.ink,
            backdropFilter: "blur(14px)",
            boxShadow: C.shadowSoft,
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d={direction < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
          </svg>
        </button>
      ))}
    </div>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 rounded-full px-3.5 py-2 text-[11px] transition-colors"
      style={{
        background: active ? C.ink : "rgba(255,255,255,0.04)",
        color: active ? C.bg : C.muted,
        border: `1px solid ${active ? C.ink : C.border}`,
        fontWeight: active ? 600 : 400,
      }}
    >
      {children}
    </button>
  )
}

function Catalogue({ onOpenDownload }: { onOpenDownload: () => void }) {
  const credentials = useTmdbCredentials()
  const configured = credentials !== null

  const [kind, setKind] = useState<MediaKind>("all")
  const [genre, setGenre] = useState<GenreSelection | null>(null)
  const [sort, setSort] = useState<SortKey>("popular")
  const [searchInput, setSearchInput] = useState("")
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const debouncedSearch = useDebouncedValue(searchInput, 400)
  const search = debouncedSearch.trim()

  const [genres, setGenres] = useState<GenreGroup | null>(null)
  const [hero, setHero] = useState<Media | null>(null)
  const [selected, setSelected] = useState<Media | null>(null)
  const [autoPlay, setAutoPlay] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [heroError, setHeroError] = useState<string | null>(null)

  const {
    items,
    loading,
    loadingMore,
    error,
    totalResults,
    hasMore,
    loadMore,
    retry,
  } = useCatalog({ kind, genre, search, sort }, configured, credentials?.value ?? "")

  const spotlight = useAnimeSpotlight(configured, credentials?.value ?? "")

  const genreOptions = useMemo(() => genresForKind(genres, kind), [genres, kind])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    if (!configured) return
    let cancelled = false

    fetchGenres()
      .then(data => {
        if (!cancelled) setGenres(data)
      })
      .catch(() => {
        // catalog errors surface through the main list
      })

    fetchHero()
      .then(data => {
        if (!cancelled) {
          setHero(data)
          setHeroError(null)
        }
      })
      .catch(err => {
        if (!cancelled) setHeroError(errorMessage(err))
      })

    return () => {
      cancelled = true
    }
  }, [configured, credentials?.value])

  useEffect(() => {
    if (!genre) return
    const stillAvailable = genreOptions.some(option => option.name === genre.name)
    if (!stillAvailable) setGenre(null)
  }, [genreOptions, genre])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSettingsOpen(false)
        setMobileSearchOpen(false)
      }
    }
    if (!settingsOpen && !mobileSearchOpen) return
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [settingsOpen, mobileSearchOpen])

  useEffect(() => {
    if (!settingsOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [settingsOpen])

  const sentinelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = sentinelRef.current
    if (!node || !hasMore || loading || loadingMore) return
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) loadMore()
      },
      { rootMargin: "600px 0px" },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, loading, loadingMore, loadMore])

  const openDetails = (media: Media, play = false) => {
    setSelected(media)
    setAutoPlay(play)
  }

  const changeKind = (next: MediaKind) => {
    setKind(next)
    setMobileSearchOpen(false)
    if (next === "anime") {
      setGenre(null)
    } else if (next !== "all" && genre) {
      const allowed = genresForKind(genres, next)
      if (!allowed.some(option => option.name === genre.name)) setGenre(null)
    }
  }

  const resetFilters = () => {
    setKind("all")
    setGenre(null)
    setSort("popular")
    setSearchInput("")
    setMobileSearchOpen(false)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  useEffect(() => {
    if (!mobileSearchOpen) return
    const desktop = window.matchMedia("(min-width: 1024px)")
    const sync = () => {
      if (desktop.matches) setMobileSearchOpen(false)
    }
    sync()
    desktop.addEventListener("change", sync)
    return () => desktop.removeEventListener("change", sync)
  }, [mobileSearchOpen])

  const submitMobileSearch = (event: FormEvent) => {
    event.preventDefault()
    setMobileSearchOpen(false)
  }

  const closeMobileSearch = () => {
    setMobileSearchOpen(false)
    setSearchInput("")
  }

  const showHero =
    Boolean(hero) && kind === "all" && !search && !genre && sort === "popular"
  const showAnimeRail =
    kind === "all" && !search && !genre && sort === "popular" && spotlight.length > 0
  const showTopTen = showHero && items.length >= 6

  const heading = search
    ? `“${search}”`
    : genre
      ? genre.name
      : kind === "anime"
        ? "Anime"
        : kind === "movie"
          ? "Films"
          : kind === "tv"
            ? "Series"
            : "Discover"

  const eyebrow = search
    ? "Search results"
    : kind === "anime"
      ? "Japanese animation"
      : kind === "movie"
        ? "Feature films"
        : kind === "tv"
          ? "TV series"
          : "Browse the library"

  const showErrorBanner = Boolean(error) && items.length > 0
  const showErrorState = Boolean(error) && items.length === 0 && !loading



  return (
    <div className="relative min-h-screen" style={{ background: C.bg }}>
      {/* Header */}
      <header
        className="fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300"
        style={{
          borderColor: scrolled ? C.border : "transparent",
          background: scrolled ? "rgba(8,8,10,0.82)" : "linear-gradient(to bottom, rgba(8,8,10,0.72), transparent)",
          backdropFilter: scrolled ? "blur(20px) saturate(140%)" : "none",
          WebkitBackdropFilter: scrolled ? "blur(20px) saturate(140%)" : "none",
        }}
      >
        <div className="cinema-shell mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-5 md:h-20 md:px-8 2xl:max-w-[1800px] 2xl:px-12">
          {mobileSearchOpen ? (
            <form onSubmit={submitMobileSearch} className="flex w-full items-center gap-2 lg:hidden">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: C.faint }}>
                  <SearchIcon size={14} />
                </span>
                <input
                  type="search"
                  autoFocus
                  placeholder="Search films, series, anime…"
                  value={searchInput}
                  onChange={event => setSearchInput(event.target.value)}
                  className="w-full rounded-full py-2.5 pl-10 pr-3 text-[13px] outline-none"
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: `1px solid ${C.borderStrong}`,
                    color: C.ink,
                  }}
                />
              </div>
              <button
                type="button"
                onClick={closeMobileSearch}
                aria-label="Close search"
                className="flex h-9 w-9 items-center justify-center rounded-full"
                style={{ color: C.muted, border: `1px solid ${C.border}`, background: C.surface }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </form>
          ) : (
            <>
              <Logo onClick={resetFilters} />

              {configured && (
                <nav className="ml-3 hidden items-center gap-1 lg:flex" aria-label="Catalogue">
                  {KINDS.map(option => {
                    const active = kind === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => changeKind(option.value)}
                        className="rounded-full px-3.5 py-2 text-[12.5px] transition-colors 2xl:text-[14px]"
                        style={{
                          color: active ? C.ink : C.muted,
                          background: active ? "rgba(255,255,255,0.07)" : "transparent",
                          border: `1px solid ${active ? C.border : "transparent"}`,
                          fontWeight: active ? 600 : 400,
                        }}
                      >
                        {option.label}
                      </button>
                    )
                  })}
                </nav>
              )}

              <div className="ml-auto flex items-center gap-2">
                {configured ? (
                  <>
                    <div className="relative hidden lg:block">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: C.faint }}>
                        <SearchIcon size={13} />
                      </span>
                      <input
                        type="search"
                        placeholder="Search titles…"
                        value={searchInput}
                        onChange={event => setSearchInput(event.target.value)}
                        className="w-40 rounded-full py-2.5 pl-9 pr-3 text-[12px] outline-none transition-all duration-200 xl:w-56 2xl:text-[13px]"
                        style={{
                          background: "rgba(255,255,255,0.05)",
                          border: `1px solid ${C.border}`,
                          color: C.ink,
                        }}
                        onFocus={event => {
                          event.target.style.boxShadow = "0 0 0 3px rgba(255,90,54,0.22)"
                          event.target.style.borderColor = "rgba(255,90,54,0.5)"
                        }}
                        onBlur={event => {
                          event.target.style.boxShadow = "none"
                          event.target.style.borderColor = C.border
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setMobileSearchOpen(true)}
                      aria-label="Search"
                      className="flex h-10 w-10 items-center justify-center rounded-full lg:hidden"
                      style={{ color: C.muted, border: `1px solid ${C.border}`, background: "rgba(255,255,255,0.05)" }}
                    >
                      <SearchIcon size={15} />
                    </button>
                  </>
                ) : (
                  <span
                    className="hidden rounded-full px-3 py-1.5 text-[9px] uppercase tracking-[0.18em] sm:inline-block"
                    style={{ color: C.faint, border: `1px solid ${C.border}` }}
                  >
                    Not connected
                  </span>
                )}

                <InstallApp onOpenDownload={onOpenDownload} />
              </div>
            </>
          )}
        </div>
      </header>

      {/* Main */}
      <main>
        {!configured ? (
          <div className="wash relative overflow-hidden">
            <div className="cinema-shell mx-auto max-w-[1400px] px-5 pb-24 pt-32 md:px-8 md:pt-44 2xl:max-w-[1800px]">
              <div className="mx-auto max-w-lg animate-fade-up text-center">
                <span
                  className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{ background: C.ink, color: C.bg }}
                >
                  <PlayMark size={16} />
                </span>
                <p
                  className="mb-4 text-[10px] font-semibold uppercase tracking-[0.3em]"
                  style={{ color: C.ember }}
                >
                  Cinéma · Private library
                </p>
                <h1
                  className="text-balance mb-4"
                  style={{
                    fontFamily: "'Inter Tight', sans-serif",
                    fontSize: "clamp(2.4rem, 5.4vw, 4rem)",
                    fontWeight: 600,
                    letterSpacing: "-0.05em",
                    lineHeight: 0.98,
                    color: C.ink,
                  }}
                >
                  A quieter way to watch everything.
                </h1>
                <p className="mb-9 text-[14px] leading-relaxed" style={{ color: C.muted }}>
                  Films, series, seasons and anime — one clean library, all in full.
                </p>
              </div>

              <ConnectTmdb configured={false} error={error} />

              <div className="mx-auto mt-12 grid max-w-3xl gap-3 sm:grid-cols-3">
                {[
                  { title: "Films", body: "Popular, top rated and new releases." },
                  { title: "Series", body: "Every season and episode, on demand." },
                  { title: "Anime", body: "A dedicated Japanese animation library." },
                ].map(item => (
                  <div
                    key={item.title}
                    className="rounded-2xl p-4"
                    style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${C.border}` }}
                  >
                    <p
                      className="mb-1 text-[13px] font-medium"
                      style={{ fontFamily: "'Inter Tight', sans-serif", color: C.ink }}
                    >
                      {item.title}
                    </p>
                    <p className="text-[11px] leading-relaxed" style={{ color: C.muted }}>
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {showHero && hero && (
              <Hero
                media={hero}
                genres={genres}
                onDetails={media => openDetails(media)}
                onPlay={media => openDetails(media, true)}
              />
            )}

            <section
              className={
                showHero
                  ? "cinema-shell mx-auto max-w-[1400px] px-5 pb-20 pt-10 md:px-8 md:pt-14 2xl:max-w-[1800px] 2xl:px-12"
                  : "cinema-shell mx-auto max-w-[1400px] px-5 pb-20 pt-28 md:px-8 md:pt-36 2xl:max-w-[1800px] 2xl:px-12"
              }
              id="browse"
            >
              {!showHero && heroError && !error && (
                <p className="mb-4 text-[9px] uppercase tracking-[0.2em]" style={{ color: C.dim }}>
                  Featured title unavailable
                </p>
              )}

              {/* Anime spotlight */}
              {showAnimeRail && (
                <div className="mb-12 md:mb-14">
                  <SectionHeading
                    eyebrow="Spotlight"
                    title="Anime"
                    action={
                      <button
                        type="button"
                        onClick={() => changeKind("anime")}
                        className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-medium transition-colors"
                        style={{
                          color: C.muted,
                          background: "rgba(255,255,255,0.04)",
                          border: `1px solid ${C.border}`,
                        }}
                        onMouseEnter={event => (event.currentTarget.style.color = C.ink)}
                        onMouseLeave={event => (event.currentTarget.style.color = C.muted)}
                      >
                        View all
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </button>
                    }
                  />

                  <Rail>
                    {spotlight.map(item => (
                      <div
                        key={item.id}
                        className="w-[126px] shrink-0 sm:w-[150px] 2xl:w-[180px] min-[2200px]:w-[210px]"
                      >
                        <MediaCard media={item} onOpen={media => openDetails(media)} />
                      </div>
                    ))}
                  </Rail>
                </div>
              )}

              {/* Top ten */}
              {showTopTen && (
                <div className="mb-12 md:mb-14">
                  <SectionHeading
                    eyebrow="This week"
                    title={
                      <>
                        Top <span style={{ color: C.ember }}>10</span> in the library
                      </>
                    }
                  />
                  <Rail>
                    {items.slice(0, 10).map((media, index) => (
                      <div
                        key={`${media.media_type ?? ""}:${media.id}`}
                        className="w-[144px] shrink-0 sm:w-[168px] lg:w-[180px] 2xl:w-[210px]"
                      >
                        <MediaCard media={media} rank={index + 1} onOpen={item => openDetails(item)} />
                      </div>
                    ))}
                  </Rail>
                </div>
              )}

              {/* Filters */}
              {!search && (
                <div className="mb-7 flex items-center gap-3 md:mb-9">
                  <div className="scrollbar-hide flex flex-1 items-center gap-1.5 overflow-x-auto pb-1">
                    {kind === "anime" ? (
                      <span
                        className="shrink-0 rounded-full px-3.5 py-2 text-[11px] font-medium"
                        style={{ color: C.ember, background: C.emberSoft, border: "1px solid rgba(255,90,54,0.26)" }}
                      >
                        Animation · Japan
                      </span>
                    ) : (
                      <>
                        <Chip active={genre === null} onClick={() => setGenre(null)}>
                          All genres
                        </Chip>
                        {genreOptions.map(option => {
                          const active = genre?.name === option.name
                          return (
                            <Chip
                              key={option.name}
                              active={active}
                              onClick={() => setGenre(active ? null : option)}
                            >
                              {option.name}
                            </Chip>
                          )
                        })}
                      </>
                    )}
                  </div>

                  <select
                    value={sort}
                    onChange={event => setSort(event.target.value as SortKey)}
                    className="shrink-0 rounded-full px-3.5 py-2 text-[11px] outline-none"
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      color: C.ink,
                      border: `1px solid ${C.border}`,
                    }}
                    aria-label="Sort results"
                  >
                    {SORTS.map(option => (
                      <option key={option.value} value={option.value} style={{ background: C.surface }}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Heading */}
              <div className="mb-5 flex items-end justify-between gap-4 md:mb-7">
                <div>
                  <p className="mb-1.5 text-[9px] font-semibold uppercase tracking-[0.28em]" style={{ color: C.faint }}>
                    {eyebrow}
                  </p>
                  <div className="flex flex-wrap items-baseline gap-3">
                    <h2
                      className="text-[26px] md:text-[34px] 2xl:text-[42px]"
                      style={{
                        fontFamily: "'Inter Tight', sans-serif",
                        fontWeight: 600,
                        color: C.ink,
                        letterSpacing: "-0.045em",
                        lineHeight: 1.02,
                      }}
                    >
                      {heading}
                    </h2>
                    {!loading && (
                      <span className="text-[11px]" style={{ color: C.faint }}>
                        {Intl.NumberFormat().format(totalResults || items.length)} titles
                      </span>
                    )}
                  </div>
                </div>

                {search && (
                  <button
                    type="button"
                    onClick={closeMobileSearch}
                    className="hidden shrink-0 rounded-full px-3.5 py-2 text-[11px] transition-colors sm:flex"
                    style={{ color: C.muted, background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}` }}
                  >
                    Clear search
                  </button>
                )}
              </div>

              {showErrorBanner && (
                <div
                  className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-4 py-3 text-[12px]"
                  style={{ background: C.dangerSoft, border: `1px solid ${C.dangerBorder}`, color: C.danger }}
                >
                  <span>{error}</span>
                  <button type="button" onClick={() => setSettingsOpen(true)} className="underline underline-offset-2">
                    Update key
                  </button>
                </div>
              )}

              {showErrorState && (
                <div
                  className="rounded-3xl px-6 py-16 text-center"
                  style={{ background: C.surface, border: `1px solid ${C.border}` }}
                >
                  <p
                    className="mb-2 text-[22px]"
                    style={{
                      fontFamily: "'Inter Tight', sans-serif",
                      fontWeight: 600,
                      letterSpacing: "-0.03em",
                      color: C.ink,
                    }}
                  >
                    Couldn’t load the catalogue
                  </p>
                  <p className="mx-auto mb-6 max-w-md text-[12px] leading-relaxed" style={{ color: C.muted }}>
                    {error}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={retry}
                      className="rounded-full px-5 py-2.5 text-[12px] font-semibold"
                      style={{ background: C.ink, color: C.bg }}
                    >
                      Try again
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      className="rounded-full px-5 py-2.5 text-[12px]"
                      style={{ color: C.ink, background: "rgba(255,255,255,0.04)", border: `1px solid ${C.borderStrong}` }}
                    >
                      Change key
                    </button>
                  </div>
                </div>
              )}

              {/* Grid */}
              {items.length > 0 && (
                <div
                  className="grid gap-x-3 gap-y-6 md:gap-x-4 md:gap-y-8"
                  style={{
                    gridTemplateColumns: "repeat(auto-fill, minmax(clamp(126px, 9vw, 220px), 1fr))",
                  }}
                >
                  {items.map(media => (
                    <MediaCard
                      key={`${media.media_type ?? ""}:${media.id}`}
                      media={media}
                      showType={kind === "all" || kind === "anime"}
                      onOpen={item => openDetails(item)}
                    />
                  ))}
                </div>
              )}

              {/* Empty */}
              {!loading && !error && items.length === 0 && (
                <div
                  className="rounded-3xl px-6 py-20 text-center"
                  style={{ background: C.surface, border: `1px solid ${C.border}` }}
                >
                  <div
                    className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full"
                    style={{ background: "rgba(255,255,255,0.05)", color: C.muted }}
                  >
                    <SearchIcon size={19} />
                  </div>
                  <p
                    className="mb-2 text-[20px]"
                    style={{
                      fontFamily: "'Inter Tight', sans-serif",
                      fontWeight: 600,
                      letterSpacing: "-0.03em",
                      color: C.ink,
                    }}
                  >
                    Nothing here yet
                  </p>
                  <p className="text-[12px]" style={{ color: C.muted }}>
                    Try a different search, genre or media type.
                  </p>
                </div>
              )}

              {/* Loading skeleton */}
              {loading && items.length === 0 && (
                <div
                  className="grid gap-x-3 gap-y-6 md:gap-x-4 md:gap-y-8"
                  style={{
                    gridTemplateColumns: "repeat(auto-fill, minmax(clamp(126px, 9vw, 220px), 1fr))",
                  }}
                >
                  {Array.from({ length: 12 }).map((_, index) => (
                    <div key={index}>
                      <div className="skeleton rounded-[14px]" style={{ aspectRatio: "2/3" }} />
                      <div className="skeleton mt-2.5 h-3 rounded-full" style={{ width: "72%" }} />
                    </div>
                  ))}
                </div>
              )}

              {loadingMore && (
                <div
                  className="mt-10 flex items-center justify-center gap-3 text-[9px] uppercase tracking-[0.2em]"
                  style={{ color: C.faint }}
                >
                  <span
                    className="inline-block h-4 w-4 rounded-full"
                    style={{
                      border: "2px solid rgba(255,255,255,0.14)",
                      borderTopColor: C.ember,
                      animation: "spin 0.8s linear infinite",
                    }}
                  />
                  Loading more
                </div>
              )}

              {hasMore && !loading && !loadingMore && (
                <div className="mt-12 flex justify-center">
                  <button
                    type="button"
                    onClick={loadMore}
                    className="rounded-full px-7 py-3 text-[12px] font-medium transition-colors"
                    style={{
                      color: C.ink,
                      background: "rgba(255,255,255,0.04)",
                      border: `1px solid ${C.borderStrong}`,
                    }}
                    onMouseEnter={event => (event.currentTarget.style.background = "rgba(255,255,255,0.09)")}
                    onMouseLeave={event => (event.currentTarget.style.background = "rgba(255,255,255,0.04)")}
                  >
                    Load more
                  </button>
                </div>
              )}

              <div ref={sentinelRef} style={{ height: 1 }} />
            </section>
          </>
        )}

        {/* Footer */}
        <footer className="border-t px-5 pb-28 pt-10 md:px-8 lg:pb-12" style={{ borderColor: C.border }}>
          <div className="cinema-shell mx-auto flex max-w-[1400px] flex-wrap items-end justify-between gap-4 2xl:max-w-[1800px] 2xl:px-12">
            <div>
              <span
                className="text-[26px] tracking-tight"
                style={{ fontFamily: "'Inter Tight', sans-serif", fontWeight: 600, color: C.ink }}
              >
                cinéma<span style={{ color: C.ember }}>.</span>
              </span>
              <p className="mt-1 max-w-sm text-[11px] leading-relaxed" style={{ color: C.faint }}>
                A quiet, cinema-grade way to browse films, series and anime.
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <a
                href="./download.html"
                onClick={event => {
                  event.preventDefault()
                  onOpenDownload()
                }}
                className="text-[11px] transition-colors"
                style={{ color: C.muted }}
                onMouseEnter={event => (event.currentTarget.style.color = C.ink)}
                onMouseLeave={event => (event.currentTarget.style.color = C.muted)}
              >
                Download the app
              </a>
              <p className="text-[9px] uppercase tracking-[0.18em]" style={{ color: C.dim }}>
                Catalogue &amp; artwork from TMDB — Playback via third-party providers
              </p>
            </div>
          </div>
        </footer>
      </main>

      {/* Mobile bottom nav */}
      {configured && (
        <nav
          className="fixed inset-x-0 bottom-0 z-40 border-t lg:hidden"
          style={{
            borderColor: C.border,
            background: "rgba(8,8,10,0.9)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            paddingBottom: "max(env(safe-area-inset-bottom), 8px)",
          }}
          aria-label="Primary"
        >
          <div className="flex items-center justify-around px-2 pt-2">
            {KINDS.map(option => {
              const active = kind === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => changeKind(option.value)}
                  className="flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition-colors"
                  style={{ color: active ? C.ink : C.faint }}
                  aria-current={active ? "page" : undefined}
                >
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full transition-colors"
                    style={{ background: active ? C.emberSoft : "transparent", color: active ? C.ember : "inherit" }}
                  >
                    {kindIcon(option.value)}
                  </span>
                  <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em]">{option.label}</span>
                </button>
              )
            })}
          </div>
        </nav>
      )}

      {selected && (
        <DetailModal
          media={selected}
          autoPlay={autoPlay}
          onClose={() => setSelected(null)}
          onSelect={media => {
            setSelected(media)
            setAutoPlay(false)
          }}
        />
      )}

      {settingsOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto p-4 pt-20 md:items-center md:pt-4"
          style={{ background: "rgba(0,0,0,0.62)", backdropFilter: "blur(8px)" }}
          onClick={() => setSettingsOpen(false)}
          role="presentation"
        >
          <div
            className="relative w-full max-w-md rounded-3xl p-5 md:p-6"
            onClick={event => event.stopPropagation()}
            role="presentation"
            style={{ background: C.surface, border: `1px solid ${C.border}`, boxShadow: C.shadow }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2
                className="text-[17px]"
                style={{ fontFamily: "'Inter Tight', sans-serif", color: C.ink, fontWeight: 600 }}
              >
                TMDB connection
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="flex h-8 w-8 items-center justify-center rounded-full"
                style={{ color: C.muted, border: `1px solid ${C.border}` }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <ConnectTmdb
              configured={configured}
              error={error}
              compact
              onClose={() => setSettingsOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
