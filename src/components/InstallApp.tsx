import { useEffect, useState } from "react"
import { isNativeApp } from "../lib/platform"
import { C } from "../lib/theme"

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>
}

type InstallNavigator = Navigator & { standalone?: boolean }

export function InstallApp() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(
    null,
  )
  const [helpOpen, setHelpOpen] = useState(false)
  const [installed, setInstalled] = useState(
    window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as InstallNavigator).standalone === true,
  )

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setInstallPrompt(null)
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt)
    window.addEventListener("appinstalled", onInstalled)
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt)
      window.removeEventListener("appinstalled", onInstalled)
    }
  }, [])

  if (isNativeApp()) return null

  const install = async () => {
    if (!installPrompt) {
      setHelpOpen(true)
      return
    }

    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      if (choice.outcome === "accepted") setInstalled(true)
      setInstallPrompt(null)
    } catch (error) {
      console.error("Could not open the browser install prompt.", error)
      setHelpOpen(true)
    }
  }

  return (
    <>
      {!installed && (
        <button
          type="button"
          onClick={() => void install()}
          aria-label="Install Cinéma app"
          className="rounded-full px-3.5 py-2 text-[11px] font-medium"
          style={{
            color: C.ink,
            background: C.surface,
            border: `1px solid ${C.border}`,
          }}
        >
          Install
        </button>
      )}

      {helpOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setHelpOpen(false)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-title"
            className="w-full max-w-md rounded-3xl p-6 sm:p-8"
            style={{
              background: C.surface,
              border: `1px solid ${C.border}`,
              boxShadow: C.shadow,
              color: C.ink,
            }}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p
                  className="mb-1 text-[10px] uppercase tracking-[0.16em]"
                  style={{ color: C.faint }}
                >
                  Cinéma app
                </p>
                <h2
                  id="install-title"
                  className="font-display text-2xl font-semibold"
                >
                  Add to your home screen
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Close install instructions"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={{ background: C.bgSoft, color: C.ink }}
              >
                ×
              </button>
            </div>

            <ol
              className="space-y-4 text-[13px] leading-relaxed"
              style={{ color: C.muted }}
            >
              <li>
                <strong style={{ color: C.ink }}>iPhone or iPad:</strong> open
                this site in Safari, tap Share, then choose “Add to Home
                Screen.”
              </li>
              <li>
                <strong style={{ color: C.ink }}>Android:</strong> open the
                browser menu and choose “Install app” or “Add to Home screen.”
              </li>
              <li>
                <strong style={{ color: C.ink }}>TV:</strong> on Android TV, use
                the browser menu if it offers “Install” or “Add to Home screen.”
                Samsung and LG TVs generally require a separately published
                native app from their TV app stores.
              </li>
            </ol>
          </section>
        </div>
      )}
    </>
  )
}
