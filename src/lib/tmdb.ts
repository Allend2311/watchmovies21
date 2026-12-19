/**
 * TMDB data layer.
 *
 * Supports both authentication styles:
 *  - v3 API key (32 character hex string) via `?api_key=`
 *  - v4 read access token (JWT, starts with "eyJ") via the Authorization header
 *
 * Credentials are read from Vite env vars first, then from a locally stored
 * value the user can paste in the UI. They never leave the browser except in
 * requests to api.themoviedb.org.
 */

export const TMDB_BASE = "https://api.themoviedb.org/3"
export const IMG_BASE = "https://image.tmdb.org/t/p"

export type MediaType = "movie" | "tv"
export type MediaKind = MediaType | "all" | "anime"
export type SortKey = "popular" | "top_rated" | "newest"

export interface Media {
  id: number
  media_type?: MediaType
  title?: string
  name?: string
  original_title?: string
  original_name?: string
  origin_country?: string[]
  overview?: string
  release_date?: string
  first_air_date?: string
  vote_average?: number
  vote_count?: number
  genre_ids?: number[]
  poster_path?: string | null
  backdrop_path?: string | null
  popularity?: number
  original_language?: string
}

export interface Genre {
  id: number
  name: string
}

export interface GenreSelection {
  name: string
  movieId?: number
  tvId?: number
}

export interface GenreGroup {
  movie: Genre[]
  tv: Genre[]
  combined: GenreSelection[]
}

export interface CastMember {
  id: number
  name: string
  character?: string
  profile_path?: string | null
  order?: number
}

export interface CrewMember {
  id: number
  name: string
  job?: string
}

export interface Video {
  id: string
  key: string
  site: string
  type: string
  name: string
  official?: boolean
}

export interface Season {
  id: number
  name: string
  overview?: string
  season_number: number
  episode_count: number
  air_date?: string | null
  poster_path?: string | null
}

export interface Episode {
  id: number
  name: string
  overview?: string
  episode_number: number
  season_number: number
  air_date?: string | null
  runtime?: number | null
  still_path?: string | null
  vote_average?: number
}

export interface Details extends Media {
  tagline?: string
  status?: string
  runtime?: number | null
  episode_run_time?: number[]
  number_of_seasons?: number
  number_of_episodes?: number
  genres?: Genre[]
  created_by?: { id: number; name: string }[]
  networks?: { id: number; name: string }[]
  credits?: { cast: CastMember[]; crew: CrewMember[] }
  videos?: { results: Video[] }
  similar?: { results: Media[] }
  recommendations?: { results: Media[] }
  seasons?: Season[]
}

export interface CatalogQuery {
  kind: MediaKind
  genre: GenreSelection | null
  search: string
  sort: SortKey
}

export interface CatalogPage {
  results: Media[]
  totalPages: number
  totalResults: number
}

export interface TmdbCredentials {
  kind: "key" | "token"
  value: string
}

export class TmdbError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = "TmdbError"
    this.status = status
  }
}

/* -------------------------------------------------------------------------- */
/* Credentials                                                                */
/* -------------------------------------------------------------------------- */

const STORAGE_KEY = "cinema.tmdb.credentials"
const listeners = new Set<() => void>()

function classify(raw: string): TmdbCredentials {
  const value = raw.trim().replace(/^Bearer\s+/i, "")
  const looksLikeToken = value.startsWith("eyJ") || value.length > 60
  return { kind: looksLikeToken ? "token" : "key", value }
}

function readEnvCredentials(): TmdbCredentials | null {
  const token = (import.meta.env.VITE_TMDB_READ_TOKEN ?? "").trim()
  const key = (import.meta.env.VITE_TMDB_API_KEY ?? "").trim()
  if (token) return { kind: "token", value: token }
  if (key) return classify(key)
  return null
}

const envCredentials = readEnvCredentials()

function readStoredCredentials(): TmdbCredentials | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<TmdbCredentials>
    if (
      parsed &&
      typeof parsed.value === "string" &&
      parsed.value.length > 0 &&
      (parsed.kind === "key" || parsed.kind === "token")
    ) {
      return { kind: parsed.kind, value: parsed.value }
    }
  } catch {
    // corrupt / unavailable storage: fall through to env credentials
  }
  return null
}

let storedCredentials: TmdbCredentials | null | undefined

function getStoredCredentials(): TmdbCredentials | null {
  if (storedCredentials === undefined)
    storedCredentials = readStoredCredentials()
  return storedCredentials
}

function emit() {
  for (const fn of listeners) fn()
}

export function getCredentials(): TmdbCredentials | null {
  return getStoredCredentials() ?? envCredentials
}

export function isTmdbConfigured(): boolean {
  return getCredentials() !== null
}

export function hasEnvCredentials(): boolean {
  return envCredentials !== null
}

export function saveCredentials(raw: string) {
  const value = raw.trim()
  if (!value) {
    clearCredentials()
    return
  }
  storedCredentials = classify(value)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storedCredentials))
  } catch {
    // ignore storage failures; the key still works for this session
  }
  cache.clear()
  emit()
}

export function clearCredentials() {
  storedCredentials = null
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
  cache.clear()
  emit()
}

export function subscribeCredentials(fn: () => void): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/* -------------------------------------------------------------------------- */
/* Requests                                                                   */
/* -------------------------------------------------------------------------- */

interface CacheEntry {
  at: number
  data: unknown
}

const CACHE_TTL = 1000 * 60 * 10
const cache = new Map<string, CacheEntry>()

export interface RequestOptions {
  credentials?: TmdbCredentials
  cache?: boolean
  signal?: AbortSignal
}

export async function request<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
  options: RequestOptions = {},
): Promise<T> {
  const cred = options.credentials ?? getCredentials()
  if (!cred) throw new TmdbError(401, "No TMDB API key configured.")

  const url = new URL(TMDB_BASE + path)
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue
    url.searchParams.set(key, String(value))
  }

  const useCache = options.cache !== false
  const cacheKey = `${cred.kind}:${cred.value}:${url.pathname}?${url.searchParams.toString()}`
  if (useCache) {
    const hit = cache.get(cacheKey)
    if (hit && Date.now() - hit.at < CACHE_TTL) return hit.data as T
  }

  const headers: Record<string, string> = { accept: "application/json" }
  if (cred.kind === "token") headers.Authorization = `Bearer ${cred.value}`
  else url.searchParams.set("api_key", cred.value)

  let res: Response
  try {
    res = await fetch(url.toString(), { headers, signal: options.signal })
  } catch (err) {
    if ((err as Error)?.name === "AbortError") throw err
    throw new TmdbError(
      0,
      "Could not reach TMDB. Check your connection and try again.",
    )
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      status_message?: string
    } | null
    const fallback =
      res.status === 401
        ? "TMDB rejected the API key. Double-check it or paste a fresh one."
        : `TMDB request failed (${res.status}).`
    throw new TmdbError(res.status, body?.status_message || fallback)
  }

  const data = (await res.json()) as T
  if (useCache) cache.set(cacheKey, { at: Date.now(), data })
  return data
}

export function clearCache() {
  cache.clear()
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

export function image(
  path: string | null | undefined,
  size: string,
): string | null {
  return path ? `${IMG_BASE}/${size}${path}` : null
}

export function mediaTitle(media: Media): string {
  return (
    media.title ||
    media.name ||
    media.original_title ||
    media.original_name ||
    "Untitled"
  )
}

export function mediaYear(media: Media): string {
  const date = media.release_date || media.first_air_date
  return date ? date.slice(0, 4) : ""
}

export function mediaDate(media: Media): string {
  return media.release_date || media.first_air_date || ""
}

export function mediaType(media: Media): MediaType {
  if (media.media_type === "tv" || media.media_type === "movie")
    return media.media_type
  return media.first_air_date || media.name ? "tv" : "movie"
}

export function mediaKey(media: Media): string {
  return `${mediaType(media)}:${media.id}`
}

export function formatRuntime(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return ""
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
}

export function formatDate(date: string | null | undefined): string {
  if (!date) return ""
  const parsed = new Date(`${date}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return date
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function rating(media: Media): string {
  return (media.vote_average ?? 0).toFixed(1)
}

export function errorMessage(err: unknown): string {
  if (err instanceof TmdbError) return err.message
  if (err instanceof Error) return err.message
  return "Something went wrong."
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

/* -------------------------------------------------------------------------- */
/* Genres                                                                     */
/* -------------------------------------------------------------------------- */

export async function fetchGenres(): Promise<GenreGroup> {
  const [movies, shows] = await Promise.all([
    request<{ genres: Genre[] }>("/genre/movie/list", { language: "en-US" }),
    request<{ genres: Genre[] }>("/genre/tv/list", { language: "en-US" }),
  ])

  // TMDB uses different names/ids for the same idea across movies and TV.
  // Map them so the combined ("All") filter can hit both catalogues at once.
  const tvAliases: Record<string, string> = {
    Action: "Action & Adventure",
    Adventure: "Action & Adventure",
    "Science Fiction": "Sci-Fi & Fantasy",
    Fantasy: "Sci-Fi & Fantasy",
    War: "War & Politics",
  }
  const coveredTvNames = new Set(Object.values(tvAliases))

  const combined = new Map<string, GenreSelection>()
  for (const genre of movies.genres) {
    combined.set(genre.name, { name: genre.name, movieId: genre.id })
  }
  for (const genre of shows.genres) {
    const existing = combined.get(genre.name)
    if (existing) {
      existing.tvId = genre.id
      continue
    }
    if (coveredTvNames.has(genre.name)) continue
    combined.set(genre.name, { name: genre.name, tvId: genre.id })
  }
  for (const [movieName, tvName] of Object.entries(tvAliases)) {
    const entry = combined.get(movieName)
    const tvGenre = shows.genres.find((genre) => genre.name === tvName)
    if (entry && tvGenre && !entry.tvId) entry.tvId = tvGenre.id
  }

  return {
    movie: movies.genres,
    tv: shows.genres,
    combined: [...combined.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    ),
  }
}

export function genresForKind(
  genres: GenreGroup | null,
  kind: MediaKind,
): GenreSelection[] {
  if (!genres || kind === "anime") return []
  if (kind === "movie")
    return genres.movie.map((g) => ({ name: g.name, movieId: g.id }))
  if (kind === "tv") return genres.tv.map((g) => ({ name: g.name, tvId: g.id }))
  return genres.combined
}

export function genreNames(
  genreIds: number[] | undefined,
  genres: GenreGroup | null,
): string[] {
  if (!genreIds || !genres) return []
  const names = new Map<number, string>()
  for (const genre of [...genres.movie, ...genres.tv])
    names.set(genre.id, genre.name)
  return genreIds
    .map((id) => names.get(id))
    .filter((name): name is string => Boolean(name))
}

/* -------------------------------------------------------------------------- */
/* Catalog                                                                    */
/* -------------------------------------------------------------------------- */

interface RawPage {
  results: Media[]
  total_pages?: number
  total_results?: number
}

function sortParams(type: MediaType, sort: SortKey, genreIds: number[]) {
  const params: Record<string, string | number> = {
    include_adult: "false",
    language: "en-US",
  }
  if (genreIds.length > 0) params.with_genres = genreIds.join(",")

  if (sort === "top_rated") {
    params.sort_by = "vote_average.desc"
    params["vote_count.gte"] = 300
  } else if (sort === "newest") {
    params.sort_by =
      type === "movie" ? "primary_release_date.desc" : "first_air_date.desc"
    params["vote_count.gte"] = 20
    params[
      type === "movie" ? "primary_release_date.lte" : "first_air_date.lte"
    ] = today()
  } else {
    params.sort_by = "popularity.desc"
  }

  return params
}

interface DiscoverOptions {
  genreIds?: number[]
  originalLanguage?: string
  originCountry?: string
}

async function discoverPage(
  type: MediaType,
  sort: SortKey,
  page: number,
  options: DiscoverOptions = {},
): Promise<CatalogPage> {
  const params: Record<string, string | number> = {
    ...sortParams(type, sort, options.genreIds ?? []),
    page,
  }
  if (options.originalLanguage)
    params.with_original_language = options.originalLanguage
  if (options.originCountry) params.with_origin_country = options.originCountry

  const data = await request<RawPage>(`/discover/${type}`, params)
  return {
    results: (data.results ?? []).map((item) => ({
      ...item,
      media_type: type,
    })),
    totalPages: Math.min(data.total_pages ?? 1, 500),
    totalResults: data.total_results ?? 0,
  }
}

function compareMedia(sort: SortKey) {
  return (a: Media, b: Media) => {
    if (sort === "top_rated") {
      return (
        (b.vote_average ?? 0) - (a.vote_average ?? 0) ||
        (b.vote_count ?? 0) - (a.vote_count ?? 0)
      )
    }
    if (sort === "newest") {
      return mediaDate(b).localeCompare(mediaDate(a))
    }
    return (b.popularity ?? 0) - (a.popularity ?? 0)
  }
}

const ANIMATION_GENRE = 16
const ANIME_LANGUAGE = "ja"

function animeGenreIds(extra?: number): number[] {
  return extra && extra !== ANIMATION_GENRE
    ? [ANIMATION_GENRE, extra]
    : [ANIMATION_GENRE]
}

export function isAnime(media: Media): boolean {
  return (
    (media.genre_ids ?? []).includes(ANIMATION_GENRE) &&
    media.original_language === ANIME_LANGUAGE
  )
}

export async function fetchCatalogPage(
  query: CatalogQuery,
  page: number,
): Promise<CatalogPage> {
  const term = query.search.trim()
  const animeKind = query.kind === "anime"
  const kind: MediaType | "all" = query.kind === "anime" ? "all" : query.kind

  if (term) {

    if (kind === "all") {
      const data = await request<RawPage>("/search/multi", {
        query: term,
        page,
        include_adult: "false",
        language: "en-US",
      })
      let results = (data.results ?? []).filter(
        (item) => item.media_type === "movie" || item.media_type === "tv",
      )
      if (animeKind) results = results.filter(isAnime)
      return {
        results,
        totalPages: Math.min(data.total_pages ?? 1, 500),
        totalResults: data.total_results ?? results.length,
      }
    }

    const data = await request<RawPage>(`/search/${kind}`, {
      query: term,
      page,
      include_adult: "false",
      language: "en-US",
    })
    return {
      results: (data.results ?? []).map((item) => ({
        ...item,
        media_type: kind as MediaType,
      })),
      totalPages: Math.min(data.total_pages ?? 1, 500),
      totalResults: data.total_results ?? 0,
    }
  }



  if (animeKind) {
    const [movies, shows] = await Promise.all([
      discoverPage("movie", query.sort, page, {
        genreIds: animeGenreIds(query.genre?.movieId),
        originalLanguage: ANIME_LANGUAGE,
      }),
      discoverPage("tv", query.sort, page, {
        genreIds: animeGenreIds(query.genre?.tvId),
        originalLanguage: ANIME_LANGUAGE,
      }),
    ])

    return {
      results: [...movies.results, ...shows.results].sort(
        compareMedia(query.sort),
      ),
      totalPages: Math.max(movies.totalPages, shows.totalPages, 1),
      totalResults: movies.totalResults + shows.totalResults,
    }
  }

  if (kind === "all" && !query.genre && query.sort === "popular") {
    const data = await request<RawPage>("/trending/all/week", {
      page,
      language: "en-US",
    })
    return {
      results: (data.results ?? []).filter(
        (item) => item.media_type === "movie" || item.media_type === "tv",
      ),
      totalPages: Math.min(data.total_pages ?? 1, 500),
      totalResults: data.total_results ?? 0,
    }
  }

  if (kind === "all") {
    const wantsMovie = !query.genre || Boolean(query.genre.movieId)
    const wantsTv = !query.genre || Boolean(query.genre.tvId)

    const [movies, shows] = await Promise.all([
      wantsMovie
        ? discoverPage("movie", query.sort, page, {
            genreIds: query.genre?.movieId ? [query.genre.movieId] : [],
          })
        : null,
      wantsTv
        ? discoverPage("tv", query.sort, page, {
            genreIds: query.genre?.tvId ? [query.genre.tvId] : [],
          })
        : null,
    ])

    const results = [
      ...(movies?.results ?? []),
      ...(shows?.results ?? []),
    ].sort(compareMedia(query.sort))

    return {
      results,
      totalPages: Math.max(movies?.totalPages ?? 0, shows?.totalPages ?? 0, 1),
      totalResults: (movies?.totalResults ?? 0) + (shows?.totalResults ?? 0),
    }
  }

  return discoverPage(kind, query.sort, page, {
    genreIds: query.genre
      ? [kind === "movie" ? query.genre.movieId : query.genre.tvId].filter(
          (id): id is number => typeof id === "number",
        )
      : [],
  })
}

export async function fetchAnimeSpotlight(limit = 14): Promise<Media[]> {
  const data = await request<RawPage>("/discover/tv", {
    with_genres: String(ANIMATION_GENRE),
    with_original_language: ANIME_LANGUAGE,
    sort_by: "popularity.desc",
    "vote_count.gte": 30,
    include_adult: "false",
    language: "en-US",
    page: 1,
  })
  return (data.results ?? [])
    .filter((item) => item.poster_path)
    .slice(0, limit)
    .map((item) => ({ ...item, media_type: "tv" as MediaType }))
}

export async function fetchHero(): Promise<Media | null> {
  const data = await request<RawPage>("/trending/all/week", {
    language: "en-US",
  })
  const picks = (data.results ?? []).filter(
    (item) =>
      (item.media_type === "movie" || item.media_type === "tv") &&
      item.backdrop_path &&
      (item.overview ?? "").length > 40,
  )
  if (picks.length === 0) return (data.results ?? [])[0] ?? null
  const top = picks.slice(0, 8)
  return top[Math.floor(Math.random() * top.length)]
}

/* -------------------------------------------------------------------------- */
/* Details                                                                    */
/* -------------------------------------------------------------------------- */

export async function fetchDetails(
  type: MediaType,
  id: number,
): Promise<Details> {
  return request<Details>(`/${type}/${id}`, {
    append_to_response: "credits,videos,similar,recommendations",
    include_image_language: "en,null",
    language: "en-US",
  })
}

export async function fetchSeason(
  tvId: number,
  seasonNumber: number,
): Promise<{ episodes: Episode[] }> {
  return request<{ episodes: Episode[] }>(
    `/tv/${tvId}/season/${seasonNumber}`,
    {
      language: "en-US",
    },
  )
}

export function pickTrailer(details: Details | null): Video | null {
  const videos = (details?.videos?.results ?? []).filter(
    (video) => video.site === "YouTube",
  )
  if (videos.length === 0) return null
  return (
    videos.find((video) => video.type === "Trailer" && video.official) ??
    videos.find((video) => video.type === "Trailer") ??
    videos.find((video) => video.type === "Teaser") ??
    videos[0]
  )
}

export interface EmbedSource {
  label: string
  url: string
}

export function embedSources(
  type: MediaType,
  id: number,
  season = 1,
  episode = 1,
): EmbedSource[] {
  if (type === "movie") {
    return [
      {
        label: "VidSrc",
        url: `https://vidsrc.me/embed/movie/${id}?autoplay=1`,
      },
      {
        label: "VidSrc XYZ",
        url: `https://vidsrc.xyz/embed/movie?tmdb=${id}&autoplay=1`,
      },
      { label: "2Embed", url: `https://www.2embed.cc/embed/${id}` },
    ]
  }
  return [
    {
      label: "VidSrc",
      url: `https://vidsrc.me/embed/tv/${id}/${season}/${episode}?autoplay=1`,
    },
    {
      label: "VidSrc XYZ",
      url: `https://vidsrc.xyz/embed/tv?tmdb=${id}&season=${season}&episode=${episode}&autoplay=1`,
    },
    {
      label: "2Embed",
      url: `https://www.2embed.cc/embedtv/${id}&s=${season}&e=${episode}`,
    },
  ]
}

export function trailerUrl(key: string): string {
  return `https://www.youtube-nocookie.com/embed/${key}?autoplay=1&rel=0`
}
