import { useEffect, useState, type ReactNode } from "react"
import { C } from "../lib/theme"

const REPO = "https://github.com/Allend2311/watchmovies21"

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

function PlayMark({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <polygon points="6,3.5 20,12 6,20.5" />
    </svg>
  )
}

function DownloadIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 19h14" />
    </svg>
  )
}

function ExternalIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M7 17 17 7M7 7h10v10" />
    </svg>
  )
}

function ArrowIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

function WindowsIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 5.5 10.5 4.45v7.05H3V5.5Zm0 13L10.5 19.55V12.5H3v6Zm8.5.17L21 20V12.5h-9.5v6.17Zm0-14.34V11.5H21V4l-9.5 1.33Z" />
    </svg>
  )
}

function AndroidIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.6 9.48l1.84-3.18a.63.63 0 1 0-1.09-.63l-1.86 3.23A8.36 8.36 0 0 0 12 7.9a8.36 8.36 0 0 0-4.49.99L5.65 5.67a.63.63 0 1 0-1.09.63L6.4 9.48A7.86 7.86 0 0 0 3 16.02V17a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-.98a7.86 7.86 0 0 0-3.4-6.54ZM7.75 14.5a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Zm8.5 0a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Z" />
    </svg>
  )
}

function WebIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.4 4 5.2 4 8.5s-1.5 6.1-4 8.5c-2.5-2.4-4-5.2-4-8.5s1.5-6.1 4-8.5Z" />
    </svg>
  )
}

function CodeIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="m8 9-3 3 3 3M16 9l3 3-3 3M13 7l-2 10" />
    </svg>
  )
}

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5" aria-label="Cinéma home">
      <span
        className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px]"
        style={{ background: C.ink, color: C.bg }}
      >
        <PlayMark />
      </span>
      <span className="font-display text-[20px] font-semibold tracking-[-0.03em]" style={{ color: C.ink }}>
        cinéma<span style={{ color: C.ember }}>.</span>
      </span>
    </button>
  )
}

function Card({
  featured,
  badge,
  icon,
  title,
  platform,
  meta,
  actions,
}: {
  featured?: boolean
  badge: string
  icon: ReactNode
  title: string
  platform: string
  meta: string[]
  actions: ReactNode
}) {
  return (
    <article
      className="group flex flex-col rounded-[22px] p-6 transition-all duration-200 hover:-translate-y-1"
      style={{
        background: featured
          ? "linear-gradient(180deg, rgba(255,90,54,0.12) 0%, rgba(255,255,255,0.02) 100%)"
          : "linear-gradient(180deg, rgba(255,255,255,0.045) 0%, rgba(255,255,255,0.015) 100%)",
        border: `1px solid ${featured ? "rgba(255,90,54,0.28)" : C.border}`,
        boxShadow: featured ? "0 0 0 1px rgba(255,90,54,0.08), 0 30px 80px -30px rgba(255,90,54,0.20)" : "none",
      }}
    >
      <span
        className="mb-5 inline-flex self-start rounded-full px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em]"
        style={{
          color: featured ? C.ember : C.muted,
          background: featured ? C.emberSoft : "rgba(255,255,255,0.04)",
          border: `1px solid ${featured ? "rgba(255,90,54,0.20)" : C.border}`,
        }}
      >
        {badge}
      </span>
      <div
        className="mb-5 flex h-[46px] w-[46px] items-center justify-center rounded-[14px]"
        style={{
          background: featured ? "rgba(255,90,54,0.14)" : "rgba(255,255,255,0.05)",
          border: `1px solid ${featured ? "rgba(255,90,54,0.22)" : C.border}`,
          color: featured ? "#ff8a72" : C.ink,
        }}
      >
        {icon}
      </div>
      <h3 className="font-display mb-1.5 text-[24px] font-semibold tracking-[-0.03em]" style={{ color: C.ink }}>
        {title}
      </h3>
      <p className="mb-4 text-[12px]" style={{ color: C.faint }}>
        {platform}
      </p>
      <div
        className="mt-auto flex flex-wrap gap-x-3.5 gap-y-1.5 pt-4 text-[11px]"
        style={{ borderTop: `1px solid ${C.border}`, color: C.faint }}
      >
        {meta.map(item => (
          <span key={item} className="inline-flex items-center gap-1.5">
            <span className="h-1 w-1 rounded-full" style={{ background: C.ember }} aria-hidden="true" />
            {item}
          </span>
        ))}
      </div>
      <div className="mt-5 flex flex-col gap-2.5">{actions}</div>
    </article>
  )
}

function ActionButton({
  variant,
  href,
  target,
  onClick,
  children,
}: {
  variant: "primary" | "ember" | "ghost"
  href?: string
  target?: string
  onClick?: () => void
  children: ReactNode
}) {
  const base =
    "inline-flex items-center justify-center gap-2.5 rounded-xl px-4 py-3.5 text-[13px] font-semibold transition-all duration-150 border"
  const styles = {
    primary: { background: C.ink, color: C.bg, borderColor: "transparent" },
    ember: { background: C.ember, color: "#fff", borderColor: "transparent" },
    ghost: { background: "transparent", color: C.muted, borderColor: C.border },
  }[variant]

  const hover =
    variant === "ghost"
      ? { onMouseEnter: (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.color = C.ink; e.currentTarget.style.borderColor = C.borderStrong }, onMouseLeave: (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.color = C.muted; e.currentTarget.style.borderColor = C.border } }
      : { onMouseEnter: (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.transform = "translateY(-1px)" }, onMouseLeave: (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.transform = "none" } }

  if (href) {
    return (
      <a className={base} href={href} target={target} rel={target ? "noopener noreferrer" : undefined} style={styles} {...hover}>
        {children}
      </a>
    )
  }
  return (
    <button type="button" className={base} style={styles} onClick={onClick} {...hover}>
      {children}
    </button>
  )
}

export function LandingPage({ onOpenApp }: { onOpenApp: () => void }) {
  const [scrolled, setScrolled] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    window.addEventListener("beforeinstallprompt", onPrompt)
    return () => window.removeEventListener("beforeinstallprompt", onPrompt)
  }, [])

  const installPwa = async () => {
    if (!installPrompt) {
      onOpenApp()
      return
    }
    await installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  return (
    <div
      className="relative min-h-screen overflow-x-hidden"
      style={{
        background: C.bg,
        color: C.ink,
        backgroundImage:
          "radial-gradient(ellipse 70% 55% at 72% -5%, rgba(255,90,54,0.16), transparent 62%), radial-gradient(ellipse 55% 45% at 10% 10%, rgba(120,96,255,0.10), transparent 60%)",
      }}
    >
      {/* Nav */}
      <header
        className="fixed inset-x-0 top-0 z-40 border-b transition-colors duration-200"
        style={{
          borderColor: scrolled ? C.border : "transparent",
          background: scrolled ? "rgba(8,8,10,0.82)" : "transparent",
          backdropFilter: scrolled ? "blur(20px) saturate(140%)" : "none",
          WebkitBackdropFilter: scrolled ? "blur(20px) saturate(140%)" : "none",
        }}
      >
        <div className="mx-auto flex h-[68px] w-[min(1180px,calc(100%-48px))] items-center justify-between gap-4 max-sm:h-16 max-sm:w-[calc(100%-40px)]">
          <Brand onClick={onOpenApp} />
          <div className="flex items-center gap-2">
            <a
              className="hidden rounded-full px-3.5 py-2.5 text-[13px] transition-colors sm:inline-block"
              style={{ color: C.muted }}
              href={REPO}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={event => (event.currentTarget.style.color = C.ink)}
              onMouseLeave={event => (event.currentTarget.style.color = C.muted)}
            >
              GitHub
            </a>
            <button
              type="button"
              onClick={onOpenApp}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold transition-transform hover:-translate-y-0.5"
              style={{ background: C.ink, color: C.bg }}
            >
              Open app
              <ArrowIcon />
            </button>
          </div>
        </div>
      </header>

      {/* Download section */}
      <main className="relative z-10 mx-auto w-[min(1180px,calc(100%-48px))] max-sm:w-[calc(100%-40px)] pb-10 pt-[128px] max-sm:pt-[104px]">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.24em]" style={{ color: C.faint }}>
              Download
            </p>
            <h1 className="font-display text-[clamp(28px,4vw,44px)] font-semibold leading-[1.05] tracking-[-0.04em]" style={{ color: C.ink }}>
              Pick your <span style={{ color: "#b9b6bf" }}>platform.</span>
            </h1>
          </div>
          <button
            type="button"
            onClick={onOpenApp}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[12px] transition-colors"
            style={{ color: C.muted, background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}` }}
            onMouseEnter={event => (event.currentTarget.style.color = C.ink)}
            onMouseLeave={event => (event.currentTarget.style.color = C.muted)}
          >
            Use the web app instead
            <ExternalIcon size={12} />
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-4 sm:grid-cols-2">
          <Card
            featured
            badge="Recommended"
            icon={<WindowsIcon />}
            title="Windows"
            platform="Windows 10 / 11 · 64-bit"
            meta={["Installer .exe", "v1.0.0"]}
            actions={
              <>
                <ActionButton variant="ember" href="https://github.com/Allend2311/watchmovies21/releases/latest/download/Cinema-Setup-1.0.0.exe">
                  <DownloadIcon />
                  Download for Windows
                </ActionButton>
                <ActionButton variant="ghost" href="https://github.com/Allend2311/watchmovies21/releases/latest/download/Cinema-Portable-1.0.0.exe">
                  Portable .exe
                </ActionButton>
              </>
            }
          />

          <Card
            badge="Mobile & TV"
            icon={<AndroidIcon />}
            title="Android"
            platform="Android phones, tablets & Google TV"
            meta={["APK package", "v1.0.0"]}
            actions={
              <>
                <ActionButton variant="primary" href="https://github.com/Allend2311/watchmovies21/releases/latest/download/app-debug.apk">
                  <DownloadIcon />
                  Download APK
                </ActionButton>
                <ActionButton variant="ghost" href="https://github.com/Allend2311/watchmovies21/blob/main/NATIVE_APPS.md" target="_blank">
                  Sideload guide <ExternalIcon size={12} />
                </ActionButton>
              </>
            }
          />

          <Card
            badge="Any device"
            icon={<WebIcon />}
            title="Web app"
            platform="Browser · PWA install"
            meta={["Instant", "No install required"]}
            actions={
              <>
                <ActionButton variant="primary" onClick={onOpenApp}>
                  Open Cinéma <ExternalIcon />
                </ActionButton>
                <ActionButton variant="ghost" onClick={() => void installPwa()}>
                  Install as app
                </ActionButton>
              </>
            }
          />

          <Card
            badge="Developers"
            icon={<CodeIcon />}
            title="Source"
            platform="GitHub · Build it yourself"
            meta={["Open source", "React · Vite · Electron"]}
            actions={
              <>
                <ActionButton variant="primary" href={`${REPO}/releases`} target="_blank">
                  All releases <ExternalIcon />
                </ActionButton>
                <ActionButton variant="ghost" href={REPO} target="_blank">
                  View on GitHub <ExternalIcon size={12} />
                </ActionButton>
              </>
            }
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 mt-10 border-t px-5 pb-10 pt-6 max-sm:px-5" style={{ borderColor: C.border }}>
        <div className="mx-auto flex w-[min(1180px,calc(100%-48px))] flex-wrap items-end justify-between gap-4 max-sm:w-[calc(100%-40px)]">
          <div>
            <div className="font-display text-[26px] font-semibold tracking-[-0.03em]">
              cinéma<span style={{ color: C.ember }}>.</span>
            </div>
            <p className="mt-1.5 text-[10px] uppercase tracking-[0.18em]" style={{ color: C.faint }}>
              Films, series &amp; anime
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-[12px]" style={{ color: C.muted }}>
            <a href="?app" onClick={event => { event.preventDefault(); onOpenApp() }} className="hover:text-white">Open app</a>
            <a href={REPO} target="_blank" rel="noopener noreferrer" className="hover:text-white">GitHub</a>
            <a href={`${REPO}/releases`} target="_blank" rel="noopener noreferrer" className="hover:text-white">Releases</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
