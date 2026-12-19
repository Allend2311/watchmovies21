import { useState, type FormEvent } from 'react'
import { clearCredentials, hasEnvCredentials, saveCredentials } from '../lib/tmdb'
import { C } from '../lib/theme'

interface Props {
  configured: boolean
  error?: string | null
  compact?: boolean
  onClose?: () => void
}

export function ConnectTmdb({ configured, error, compact = false, onClose }: Props) {
  const [value, setValue] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!value.trim()) return
    saveCredentials(value)
    setValue('')
  }

  return (
    <div
      className={compact ? 'w-full' : 'w-full max-w-md'}
      style={
        compact
          ? undefined
          : {
              background: C.surface,
              border: `1px solid ${C.border}`,
              borderRadius: 24,
              padding: 'clamp(1.5rem, 4vw, 2.25rem)',
              boxShadow: C.shadow,
            }
      }
    >
      {!compact && (
        <>
          <span
            className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl"
            style={{ background: C.lilac, color: C.ink }}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 0 1 0 10h-2M8 12h8" />
            </svg>
          </span>
          <h2
            className="mb-2 text-2xl"
            style={{
              fontFamily: "'Inter Tight', sans-serif",
              color: C.ink,
              fontWeight: 600,
              letterSpacing: '-0.03em',
            }}
          >
            Connect TMDB
          </h2>
          <p className="mb-6 text-[13px] leading-relaxed" style={{ color: C.muted }}>
            Cinéma streams its entire catalogue — films, series, seasons, episodes and anime — live
            from The Movie Database. Add a free TMDB key to start browsing.
          </p>
        </>
      )}

      {configured && (
        <div
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-[11px]"
          style={{
            background: C.successSoft,
            border: `1px solid ${C.successBorder}`,
            color: C.success,
          }}
        >
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: C.success }} />
            TMDB connected
          </span>
          <div className="flex items-center gap-3">
            {onClose && (
              <button type="button" onClick={onClose} className="underline underline-offset-2">
                Done
              </button>
            )}
            {!hasEnvCredentials() && (
              <button
                type="button"
                onClick={() => clearCredentials()}
                className="underline underline-offset-2"
                style={{ color: C.muted }}
              >
                Disconnect
              </button>
            )}
          </div>
        </div>
      )}

      {error && (
        <div
          className="mb-4 rounded-xl px-3.5 py-2.5 text-[11px] leading-relaxed"
          style={{
            background: C.dangerSoft,
            border: `1px solid ${C.dangerBorder}`,
            color: C.danger,
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder="API key (v3) or read token (v4)"
          value={value}
          onChange={event => setValue(event.target.value)}
          className="flex-1 rounded-xl px-3.5 py-3 text-sm outline-none transition-shadow"
          style={{
            background: C.bg,
            border: `1px solid ${C.border}`,
            color: C.ink,
          }}
          onFocus={event => (event.target.style.boxShadow = '0 0 0 3px rgba(255,90,54,0.2)')}
          onBlur={event => (event.target.style.boxShadow = 'none')}
        />
        <button
          type="submit"
          disabled={!value.trim()}
          className="rounded-xl px-5 py-3 text-sm font-medium transition-opacity"
          style={{
            background: C.ink,
            color: C.bg,
            opacity: value.trim() ? 1 : 0.35,
            cursor: value.trim() ? 'pointer' : 'not-allowed',
          }}
        >
          {configured ? 'Replace key' : 'Connect'}
        </button>
      </form>

      <p className="mt-4 text-[11px] leading-relaxed" style={{ color: C.faint }}>
        Create a free key at{' '}
        <a
          href="https://www.themoviedb.org/settings/api"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: C.ink }}
          className="underline underline-offset-2"
        >
          themoviedb.org/settings/api
        </a>
        . It is stored only in this browser and sent directly to TMDB. For deployments, set{' '}
        <code style={{ color: C.muted }}>VITE_TMDB_API_KEY</code> or{' '}
        <code style={{ color: C.muted }}>VITE_TMDB_READ_TOKEN</code>.
      </p>
    </div>
  )
}
