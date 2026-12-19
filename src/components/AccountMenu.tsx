import { useEffect, useRef, useState } from 'react'
import { initials } from '../lib/auth'
import { useAuth } from '../lib/auth-context'
import { C } from '../lib/theme'

interface Props {
  onProfile: () => void
  onSettings: () => void
}

export function AccountMenu({ onProfile, onSettings }: Props) {
  const { user, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!user) return null

  const run = (action: () => void) => {
    setOpen(false)
    action()
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-[11px] font-semibold transition-transform duration-200 hover:scale-105"
        style={{
          background: C.lilac,
          color: C.ink,
          border: `1px solid ${open ? C.borderStrong : C.border}`,
        }}
      >
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          initials(user.name)
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account"
          className="absolute right-0 top-[calc(100%+10px)] w-64 animate-fade-in overflow-hidden rounded-2xl"
          style={{
            background: C.surface,
            border: `1px solid ${C.border}`,
            boxShadow: C.shadow,
          }}
        >
          <div className="flex items-center gap-3 border-b px-4 py-3.5" style={{ borderColor: C.border }}>
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-[12px] font-semibold"
              style={{ background: C.lilac, color: C.ink }}
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                initials(user.name)
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium" style={{ color: C.ink }}>
                {user.name}
              </p>
              <p className="truncate text-[11px]" style={{ color: C.faint }}>
                {user.email}
              </p>
            </div>
          </div>

          <div className="p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => run(onProfile)}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[12px] transition-colors"
              style={{ color: C.inkSoft }}
              onMouseEnter={event => (event.currentTarget.style.background = C.bgSoft)}
              onMouseLeave={event => (event.currentTarget.style.background = 'transparent')}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="12" cy="8" r="3.5" />
                <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
              </svg>
              Profile
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => run(onSettings)}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[12px] transition-colors"
              style={{ color: C.inkSoft }}
              onMouseEnter={event => (event.currentTarget.style.background = C.bgSoft)}
              onMouseLeave={event => (event.currentTarget.style.background = 'transparent')}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              TMDB connection
            </button>
          </div>

          <div className="border-t p-1.5" style={{ borderColor: C.border }}>
            <button
              type="button"
              role="menuitem"
              onClick={() => run(() => void signOut())}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[12px] transition-colors"
              style={{ color: C.danger }}
              onMouseEnter={event => (event.currentTarget.style.background = C.dangerSoft)}
              onMouseLeave={event => (event.currentTarget.style.background = 'transparent')}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
              </svg>
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
