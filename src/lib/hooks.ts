import { useCallback, useEffect, useRef, useState } from 'react'
import {
  errorMessage,
  fetchAnimeSpotlight,
  fetchCatalogPage,
  getCredentials,
  mediaKey,
  subscribeCredentials,
  type CatalogQuery,
  type Media,
  type TmdbCredentials,
} from './tmdb'

export function useDebouncedValue<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}

export function useTmdbCredentials(): TmdbCredentials | null {
  const [credentials, setCredentials] = useState<TmdbCredentials | null>(() => getCredentials())

  useEffect(() => subscribeCredentials(() => setCredentials(getCredentials())), [])

  return credentials
}

export function useAnimeSpotlight(enabled: boolean, revision = ''): Media[] {
  const [items, setItems] = useState<Media[]>([])

  useEffect(() => {
    if (!enabled) {
      setItems([])
      return
    }

    let cancelled = false
    fetchAnimeSpotlight(14)
      .then(data => {
        if (!cancelled) setItems(data)
      })
      .catch(() => {
        // the spotlight is optional; ignore failures
      })

    return () => {
      cancelled = true
    }
  }, [enabled, revision])

  return items
}

function querySignature(query: CatalogQuery): string {
  return [
    query.kind,
    query.genre?.name ?? '',
    query.genre?.movieId ?? '',
    query.genre?.tvId ?? '',
    query.sort,
    query.search.trim(),
  ].join('|')
}

export function useCatalog(query: CatalogQuery, enabled: boolean, revision = '') {
  const [items, setItems] = useState<Media[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalResults, setTotalResults] = useState(0)
  const [nonce, setNonce] = useState(0)

  const queryRef = useRef(query)
  queryRef.current = query

  const signature = querySignature(query)
  const requestId = useRef(0)
  const busy = useRef(false)

  useEffect(() => {
    if (!enabled) {
      setItems([])
      setLoading(false)
      setError(null)
      return
    }

    const id = ++requestId.current
    let cancelled = false
    setLoading(true)
    setError(null)

    fetchCatalogPage(queryRef.current, 1)
      .then(result => {
        if (cancelled || id !== requestId.current) return
        setItems(result.results)
        setPage(1)
        setTotalPages(result.totalPages)
        setTotalResults(result.totalResults)
      })
      .catch(err => {
        if (cancelled || id !== requestId.current) return
        setItems([])
        setTotalPages(1)
        setTotalResults(0)
        setError(errorMessage(err))
      })
      .finally(() => {
        if (cancelled || id !== requestId.current) return
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [signature, enabled, nonce, revision])

  const loadMore = useCallback(async () => {
    if (busy.current || !enabled) return
    if (page >= totalPages) return
    const id = requestId.current
    busy.current = true
    setLoadingMore(true)

    try {
      const next = page + 1
      const result = await fetchCatalogPage(queryRef.current, next)
      if (id !== requestId.current) return
      setItems(prev => {
        const seen = new Set(prev.map(mediaKey))
        const additions = result.results.filter(item => !seen.has(mediaKey(item)))
        return [...prev, ...additions]
      })
      setPage(next)
      setTotalPages(result.totalPages)
      setTotalResults(result.totalResults)
    } catch (err) {
      if (id === requestId.current) setError(errorMessage(err))
    } finally {
      busy.current = false
      setLoadingMore(false)
    }
  }, [enabled, page, totalPages])

  const retry = useCallback(() => setNonce(value => value + 1), [])

  return {
    items,
    loading,
    loadingMore,
    error,
    totalResults,
    hasMore: page < totalPages,
    loadMore,
    retry,
  }
}
