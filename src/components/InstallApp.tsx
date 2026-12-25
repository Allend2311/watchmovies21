import { isNativeApp } from "../lib/platform"
import { C } from "../lib/theme"

/** Opens the full download/install page (Windows, Android, Web/PWA). */
export function InstallApp({ onOpenDownload }: { onOpenDownload: () => void }) {
  if (isNativeApp()) return null

  return (
    <button
      type="button"
      onClick={onOpenDownload}
      aria-label="Download and install Cinéma app"
      className="rounded-full px-3.5 py-2 text-[11px] font-medium transition-colors"
      style={{
        color: C.ink,
        background: C.surface,
        border: `1px solid ${C.border}`,
      }}
      onMouseEnter={event => {
        event.currentTarget.style.background = C.surfaceRaised
        event.currentTarget.style.borderColor = C.borderStrong
      }}
      onMouseLeave={event => {
        event.currentTarget.style.background = C.surface
        event.currentTarget.style.borderColor = C.border
      }}
    >
      Install
    </button>
  )
}
