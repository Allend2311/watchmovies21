/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TMDB_API_KEY?: string
  readonly VITE_TMDB_READ_TOKEN?: string
  /** Optional direct MP4/WebM stream used by the native player. */
  readonly VITE_STREAM_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
