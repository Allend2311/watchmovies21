import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { C } from '../lib/theme'

export interface VideoPlayerProps {
  src: string
  poster?: string | null
  title?: string
  subtitle?: string
  badge?: string
  autoPlay?: boolean
  startAt?: number
  onClose?: () => void
  className?: string
}

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2]
const HIDE_DELAY = 2800

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const total = Math.floor(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const rest = total % 60
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
  }
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  switch (name) {
    case 'play':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M7 4.5v15l13-7.5z" />
        </svg>
      )
    case 'pause':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <rect x="6" y="4.5" width="4" height="15" rx="1.2" />
          <rect x="14" y="4.5" width="4" height="15" rx="1.2" />
        </svg>
      )
    case 'back10':
      return (
        <svg {...common} fill="none">
          <path d="M3.5 8.5V3.8M3.5 8.5h4.7" />
          <path d="M4 8a8.5 8.5 0 1 1-1.2 6.4" />
          <text
            x="12"
            y="16.5"
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
            fill="currentColor"
            stroke="none"
          >
            10
          </text>
        </svg>
      )
    case 'forward10':
      return (
        <svg {...common} fill="none">
          <path d="M20.5 8.5V3.8M20.5 8.5h-4.7" />
          <path d="M20 8a8.5 8.5 0 1 0 1.2 6.4" />
          <text
            x="12"
            y="16.5"
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
            fill="currentColor"
            stroke="none"
          >
            10
          </text>
        </svg>
      )
    case 'volume':
      return (
        <svg {...common}>
          <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5z" fill="currentColor" stroke="none" />
          <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
        </svg>
      )
    case 'muted':
      return (
        <svg {...common}>
          <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5z" fill="currentColor" stroke="none" />
          <path d="m16 9.5 5 5M21 9.5l-5 5" />
        </svg>
      )
    case 'fullscreen':
      return (
        <svg {...common}>
          <path d="M4 9V4.5h5M20 9V4.5h-5M4 15v4.5h5M20 15v4.5h-5" />
        </svg>
      )
    case 'exitFullscreen':
      return (
        <svg {...common}>
          <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
        </svg>
      )
    case 'pip':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <rect x="12" y="11" width="7" height="6" rx="1.2" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      )
    case 'close':
      return (
        <svg {...common} strokeWidth={2}>
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      )
    case 'replay':
      return (
        <svg {...common}>
          <path d="M3.5 12a8.5 8.5 0 1 0 2.7-6.2L3.5 8.5" />
          <path d="M3.5 3.8v4.7h4.7" />
        </svg>
      )
    default:
      return null
  }
}

type IconName =
  | 'play'
  | 'pause'
  | 'back10'
  | 'forward10'
  | 'volume'
  | 'muted'
  | 'fullscreen'
  | 'exitFullscreen'
  | 'pip'
  | 'settings'
  | 'close'
  | 'replay'

export function VideoPlayer({
  src,
  poster,
  title,
  subtitle,
  badge,
  autoPlay = false,
  startAt = 0,
  onClose,
  className,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const shellRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const settingsRef = useRef<HTMLDivElement>(null)
  const hideTimer = useRef<number | null>(null)
  const lastVolume = useRef(1)

  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [buffered, setBuffered] = useState<Array<{ start: number; end: number }>>([])
  const [volume, setVolume] = useState(1)
  const [muted, setMuted] = useState(false)
  const [rate, setRate] = useState(1)
  const [fullscreen, setFullscreen] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [scrubbing, setScrubbing] = useState(false)
  const [hoverPct, setHoverPct] = useState<number | null>(null)
  const [waiting, setWaiting] = useState(false)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ended, setEnded] = useState(false)

  const pct = duration > 0 ? clamp(current / duration, 0, 1) : 0
  const isHls = /\.m3u8(\?|#|$)/i.test(src)

  const clearHideTimer = useCallback(() => {
    if (hideTimer.current !== null) {
      window.clearTimeout(hideTimer.current)
      hideTimer.current = null
    }
  }, [])

  const scheduleHide = useCallback(() => {
    clearHideTimer()
    if (settingsOpen || scrubbing) return
    hideTimer.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setControlsVisible(false)
    }, HIDE_DELAY)
  }, [clearHideTimer, scrubbing, settingsOpen])

  const revealControls = useCallback(() => {
    setControlsVisible(true)
    scheduleHide()
  }, [scheduleHide])

  useEffect(() => {
    if (!playing) {
      setControlsVisible(true)
      clearHideTimer()
      return
    }
    revealControls()
  }, [playing, revealControls, clearHideTimer])

  useEffect(() => clearHideTimer, [clearHideTimer])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.volume = volume
    video.muted = muted
    video.playbackRate = rate
  }, [volume, muted, rate, src])

  useEffect(() => {
    if (!autoPlay) return
    const video = videoRef.current
    if (!video || isHls) return
    const attempt = video.play()
    if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {})
  }, [autoPlay, src, isHls])

  // HLS streams need either native Safari support or hls.js wired to the element.
  useEffect(() => {
    if (!isHls) return
    const video = videoRef.current
    if (!video) return

    let disposed = false
    let instance: { destroy: () => void } | null = null
    const start = () => {
      if (!autoPlay) return
      void video.play().catch(() => {})
    }

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src
      video.addEventListener('loadedmetadata', start, { once: true })
      return () => {
        video.removeEventListener('loadedmetadata', start)
        video.removeAttribute('src')
      }
    }

    import('hls.js')
      .then(({ default: Hls }) => {
        if (disposed) return
        if (!Hls.isSupported()) {
          setError('HLS playback is not supported in this browser.')
          setWaiting(false)
          return
        }
        const hls = new Hls({ enableWorker: true })
        instance = hls
        hls.loadSource(src)
        hls.attachMedia(video)
        hls.on(Hls.Events.MANIFEST_PARSED, start)
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return
          setError('This stream could not be loaded.')
          setWaiting(false)
        })
      })
      .catch(() => {
        if (!disposed) {
          setError('This stream could not be loaded.')
          setWaiting(false)
        }
      })

    return () => {
      disposed = true
      instance?.destroy()
    }
  }, [autoPlay, isHls, src])

  useEffect(() => {
    setCurrent(0)
    setDuration(0)
    setBuffered([])
    setEnded(false)
    setReady(false)
    setWaiting(true)
    setError(null)
  }, [src])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const onFullscreen = () => setFullscreen(document.fullscreenElement === shellRef.current)
    document.addEventListener('fullscreenchange', onFullscreen)
    return () => document.removeEventListener('fullscreenchange', onFullscreen)
  }, [])

  useEffect(() => {
    if (!settingsOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (!settingsRef.current?.contains(event.target as Node)) setSettingsOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [settingsOpen])

  const togglePlay = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    if (video.paused || video.ended) {
      if (video.ended) {
        video.currentTime = 0
        setEnded(false)
      }
      const attempt = video.play()
      if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {})
    } else {
      video.pause()
    }
    revealControls()
  }, [revealControls])

  const seekTo = useCallback((seconds: number) => {
    const video = videoRef.current
    if (!video || !Number.isFinite(video.duration)) return
    const next = clamp(seconds, 0, video.duration)
    video.currentTime = next
    setCurrent(next)
    setEnded(false)
  }, [])

  const seekBy = useCallback(
    (delta: number) => {
      const video = videoRef.current
      if (!video) return
      seekTo(video.currentTime + delta)
      revealControls()
    },
    [seekTo, revealControls],
  )

  const changeVolume = useCallback(
    (next: number) => {
      const value = clamp(next, 0, 1)
      setVolume(value)
      setMuted(value === 0)
      if (value > 0) lastVolume.current = value
    },
    [],
  )

  const toggleMute = useCallback(() => {
    const video = videoRef.current
    if (muted) {
      setMuted(false)
      setVolume(lastVolume.current || 1)
      return
    }
    if (video) lastVolume.current = video.volume || 1
    setMuted(true)
  }, [muted])

  const toggleFullscreen = useCallback(async () => {
    const shell = shellRef.current
    if (!shell) return
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await shell.requestFullscreen()
    } catch {
      // Browsers can refuse fullscreen; the player keeps working without it.
    }
  }, [])

  const togglePip = useCallback(async () => {
    const video = videoRef.current
    if (!video || !document.pictureInPictureEnabled) return
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture()
      else await video.requestPictureInPicture()
    } catch {
      // ignore unsupported / blocked PiP
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      // Leave typing and native control activation to the focused element.
      if (
        target &&
        (target.isContentEditable ||
          /^(input|textarea|select|button|a)$/i.test(target.tagName))
      ) {
        return
      }

      const key = event.key.toLowerCase()
      if (key === ' ' || key === 'k') {
        event.preventDefault()
        togglePlay()
        return
      }
      if (key === 'arrowright' || key === 'l') {
        event.preventDefault()
        seekBy(10)
        return
      }
      if (key === 'arrowleft' || key === 'j') {
        event.preventDefault()
        seekBy(-10)
        return
      }
      if (key === 'arrowup') {
        event.preventDefault()
        changeVolume(volume + 0.05)
        revealControls()
        return
      }
      if (key === 'arrowdown') {
        event.preventDefault()
        changeVolume(volume - 0.05)
        revealControls()
        return
      }
      if (key === 'm') {
        toggleMute()
        revealControls()
        return
      }
      if (key === 'f') {
        void toggleFullscreen()
        return
      }
      if (/^[0-9]$/.test(key) && duration > 0) {
        seekTo((Number(key) / 10) * duration)
        revealControls()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [
    togglePlay,
    seekBy,
    changeVolume,
    volume,
    toggleMute,
    toggleFullscreen,
    seekTo,
    duration,
    revealControls,
  ])

  const syncBuffered = () => {
    const video = videoRef.current
    if (!video) return
    const ranges: Array<{ start: number; end: number }> = []
    for (let index = 0; index < video.buffered.length; index += 1) {
      ranges.push({
        start: video.buffered.start(index),
        end: video.buffered.end(index),
      })
    }
    setBuffered(ranges)
  }

  const seekFromPointer = (clientX: number) => {
    const rect = barRef.current?.getBoundingClientRect()
    if (!rect || !Number.isFinite(duration) || duration <= 0) return
    const ratio = clamp((clientX - rect.left) / rect.width, 0, 1)
    seekTo(ratio * duration)
  }

  const onBarPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    setScrubbing(true)
    setControlsVisible(true)
    seekFromPointer(event.clientX)
  }

  const onBarPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = barRef.current?.getBoundingClientRect()
    if (rect) {
      setHoverPct(clamp((event.clientX - rect.left) / rect.width, 0, 1))
    }
    if (scrubbing) seekFromPointer(event.clientX)
  }

  const onBarPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    setScrubbing(false)
    scheduleHide()
  }

  const inert = !controlsVisible && playing
  const hoverTime = hoverPct !== null ? hoverPct * duration : 0

  const bufferedSegments = useMemo(
    () =>
      duration > 0
        ? buffered.map((range, index) => ({
            key: index,
            left: (range.start / duration) * 100,
            width: (Math.max(0, range.end - range.start) / duration) * 100,
          }))
        : [],
    [buffered, duration],
  )

  return (
    <div
      ref={shellRef}
      className={`player-shell group relative w-full overflow-hidden rounded-2xl ${className ?? ''}`}
      style={{
        background: '#000000',
        border: `1px solid ${C.border}`,
        boxShadow: C.shadow,
        cursor: inert ? 'none' : 'default',
      }}
      onMouseMove={revealControls}
      onTouchStart={revealControls}
      onFocusCapture={revealControls}
      onMouseLeave={() => {
        if (playing && !settingsOpen && !scrubbing) setControlsVisible(false)
      }}
    >
      <div className="relative" style={{ aspectRatio: '16 / 9' }}>
        <video
          ref={videoRef}
          key={src}
          src={isHls ? undefined : src}
          poster={poster ?? undefined}
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full bg-black object-contain"
          onClick={togglePlay}
          onDoubleClick={() => void toggleFullscreen()}
          onLoadedMetadata={event => {
            const video = event.currentTarget
            setDuration(video.duration || 0)
            setReady(true)
            setWaiting(false)
            if (startAt > 0 && startAt < video.duration) video.currentTime = startAt
          }}
          onTimeUpdate={event => {
            if (!scrubbing) setCurrent(event.currentTarget.currentTime)
          }}
          onProgress={syncBuffered}
          onCanPlay={() => {
            setWaiting(false)
            setReady(true)
          }}
          onPlaying={() => {
            setPlaying(true)
            setWaiting(false)
            setEnded(false)
            setError(null)
          }}
          onPause={() => setPlaying(false)}
          onWaiting={() => setWaiting(true)}
          onPlay={() => setPlaying(true)}
          onEnded={() => {
            setPlaying(false)
            setEnded(true)
            setControlsVisible(true)
          }}
          onVolumeChange={event => {
            setVolume(event.currentTarget.volume)
            setMuted(event.currentTarget.muted)
          }}
          onRateChange={event => setRate(event.currentTarget.playbackRate)}
          onError={() => {
            setError('This stream could not be loaded.')
            setWaiting(false)
          }}
        />

        {/* Click-anywhere surface, so the whole frame toggles playback */}
        <button
          type="button"
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={() => {
            if (!controlsVisible && playing) {
              revealControls()
              return
            }
            togglePlay()
          }}
          onDoubleClick={() => void toggleFullscreen()}
          className="absolute inset-0 h-full w-full"
          style={{ background: 'transparent' }}
        />

        {/* Buffering */}
        {waiting && !error && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span
              className="inline-block h-12 w-12 rounded-full"
              style={{
                border: '2px solid rgba(255,255,255,0.18)',
                borderTopColor: '#ffffff',
                animation: 'spin 0.75s linear infinite',
              }}
            />
          </div>
        )}

        {/* Big pause / replay affordance */}
        {!playing && !waiting && !error && controlsVisible && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span
              className="flex h-20 w-20 items-center justify-center rounded-full transition-transform duration-300"
              style={{
                background: 'rgba(8,8,10,0.55)',
                border: '1px solid rgba(255,255,255,0.22)',
                backdropFilter: 'blur(14px)',
                color: '#ffffff',
                boxShadow: '0 20px 50px -20px rgba(0,0,0,0.9)',
              }}
            >
              <Icon name={ended ? 'replay' : 'play'} size={ended ? 28 : 26} />
            </span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center"
            style={{ background: 'rgba(8,8,10,0.88)' }}
          >
            <p className="text-[13px] font-medium" style={{ color: C.ink }}>
              {error}
            </p>
            <p className="max-w-sm text-[11px]" style={{ color: C.faint }}>
              Try another source below, or open the stream in a new tab.
            </p>
            <button
              type="button"
              onClick={() => {
                setError(null)
                const video = videoRef.current
                if (video) {
                  video.load()
                  void video.play().catch(() => {})
                }
              }}
              className="rounded-full px-4 py-2 text-[11px] font-medium"
              style={{ background: C.ember, color: '#0a0a0c' }}
            >
              Retry
            </button>
          </div>
        )}

        {/* Top bar */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-4 transition-opacity duration-300 md:p-5"
          style={{
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.72), transparent)',
            opacity: controlsVisible ? 1 : 0,
          }}
          inert={!controlsVisible}
        >
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2">
              {badge && (
                <span
                  className="rounded-full px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.18em]"
                  style={{ background: C.ember, color: '#0a0a0c' }}
                >
                  {badge}
                </span>
              )}
              {subtitle && (
                <span
                  className="text-[9px] font-medium uppercase tracking-[0.18em]"
                  style={{ color: 'rgba(255,255,255,0.62)' }}
                >
                  {subtitle}
                </span>
              )}
            </div>
            {title && (
              <p
                className="truncate text-[13px] font-medium md:text-[15px]"
                style={{ color: '#ffffff', textShadow: '0 1px 12px rgba(0,0,0,0.6)' }}
              >
                {title}
              </p>
            )}
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close player"
              className="pointer-events-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors"
              style={{
                background: 'rgba(0,0,0,0.4)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#ffffff',
                backdropFilter: 'blur(10px)',
              }}
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>

        {/* Controls */}
        <div
          className="absolute inset-x-0 bottom-0 transition-all duration-300"
          style={{
            background:
              'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.55) 46%, transparent 100%)',
            paddingTop: 46,
            opacity: controlsVisible ? 1 : 0,
            transform: controlsVisible ? 'translateY(0)' : 'translateY(10px)',
            pointerEvents: controlsVisible ? 'auto' : 'none',
          }}
          inert={!controlsVisible}
        >
          <div className="px-3 pb-3 md:px-4 md:pb-3.5">
            {/* Progress */}
            <div className="group/bar relative mb-2.5 pt-2">
              <div
                ref={barRef}
                role="slider"
                tabIndex={0}
                aria-label="Seek"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                aria-valuenow={Math.round(current)}
                onPointerDown={onBarPointerDown}
                onPointerMove={onBarPointerMove}
                onPointerUp={onBarPointerUp}
                onPointerLeave={() => setHoverPct(null)}
                onKeyDown={event => {
                  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
                  event.stopPropagation()
                  event.preventDefault()
                  seekBy(event.key === 'ArrowRight' ? 10 : -10)
                }}
                className="relative h-4 cursor-pointer touch-none"
              >
                <div
                  className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full"
                  style={{ background: 'rgba(255,255,255,0.2)' }}
                >
                  {bufferedSegments.map(segment => (
                    <span
                      key={segment.key}
                      className="absolute top-0 h-full rounded-full"
                      style={{
                        left: `${segment.left}%`,
                        width: `${segment.width}%`,
                        background: 'rgba(255,255,255,0.32)',
                      }}
                    />
                  ))}
                </div>
                <div
                  className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full"
                  style={{ width: `${pct * 100}%`, background: C.ember }}
                />
                <span
                  className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white transition-transform duration-150"
                  style={{
                    left: `${pct * 100}%`,
                    transform: `translate(-50%, -50%) scale(${scrubbing ? 1.25 : 1})`,
                    boxShadow: '0 0 0 3px rgba(255,90,54,0.28)',
                  }}
                />
                {hoverPct !== null && duration > 0 && (
                  <div
                    className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded px-1.5 py-0.5 text-[10px] font-medium tabular-nums"
                    style={{
                      left: `${hoverPct * 100}%`,
                      background: 'rgba(0,0,0,0.82)',
                      border: '1px solid rgba(255,255,255,0.14)',
                      color: '#ffffff',
                    }}
                  >
                    {formatTime(hoverTime)}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 md:gap-2">
              <PlayerButton label={playing ? 'Pause' : 'Play'} onClick={togglePlay} emphasized>
                <Icon name={ended ? 'replay' : playing ? 'pause' : 'play'} size={17} />
              </PlayerButton>

              <PlayerButton label="Back 10 seconds" onClick={() => seekBy(-10)}>
                <Icon name="back10" size={18} />
              </PlayerButton>

              <PlayerButton
                className="hidden sm:flex"
                label="Forward 10 seconds"
                onClick={() => seekBy(10)}
              >
                <Icon name="forward10" size={18} />
              </PlayerButton>

              <div className="group/volume flex items-center gap-1.5">
                <PlayerButton label={muted ? 'Unmute' : 'Mute'} onClick={toggleMute}>
                  <Icon name={muted || volume === 0 ? 'muted' : 'volume'} size={18} />
                </PlayerButton>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={muted ? 0 : volume}
                  onChange={event => changeVolume(Number(event.target.value))}
                  aria-label="Volume"
                  className="player-range hidden w-0 opacity-0 transition-all duration-200 group-hover/volume:w-20 group-hover/volume:opacity-100 focus-visible:w-20 focus-visible:opacity-100 md:block"
                />
              </div>

              <span
                className="ml-1 shrink-0 text-[10px] font-medium tabular-nums md:text-[11px]"
                style={{ color: 'rgba(255,255,255,0.82)' }}
              >
                {formatTime(current)}
                <span style={{ color: 'rgba(255,255,255,0.4)' }}> / {formatTime(duration)}</span>
              </span>

              <div className="flex-1" />

              <div className="relative" ref={settingsRef}>
                <PlayerButton
                  label="Playback settings"
                  active={settingsOpen}
                  onClick={() => setSettingsOpen(open => !open)}
                >
                  <span className="flex items-center gap-1">
                    <Icon name="settings" size={16} />
                    <span className="hidden text-[10px] font-semibold lg:inline">
                      {rate === 1 ? '1×' : `${rate}×`}
                    </span>
                  </span>
                </PlayerButton>

                {settingsOpen && (
                  <div
                    className="absolute bottom-[calc(100%+10px)] right-0 w-44 overflow-hidden rounded-xl p-1.5 animate-fade-in"
                    style={{
                      background: 'rgba(16,16,20,0.96)',
                      border: `1px solid ${C.borderStrong}`,
                      boxShadow: C.shadow,
                      backdropFilter: 'blur(18px)',
                    }}
                  >
                    <p
                      className="px-2.5 pb-1.5 pt-1 text-[8px] uppercase tracking-[0.2em]"
                      style={{ color: C.faint }}
                    >
                      Playback speed
                    </p>
                    <div className="grid grid-cols-2 gap-0.5">
                      {RATES.map(option => {
                        const active = rate === option
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => {
                              setRate(option)
                              setSettingsOpen(false)
                            }}
                            className="flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] transition-colors"
                            style={{
                              background: active ? 'rgba(255,90,54,0.16)' : 'transparent',
                              color: active ? C.ink : C.muted,
                            }}
                          >
                            {option === 1 ? 'Normal' : `${option}×`}
                            {active && <span style={{ color: C.ember }}>●</span>}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>

              {typeof document !== 'undefined' && document.pictureInPictureEnabled && (
                <PlayerButton className="hidden sm:flex" label="Picture in picture" onClick={() => void togglePip()}>
                  <Icon name="pip" size={18} />
                </PlayerButton>
              )}

              <PlayerButton label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'} onClick={() => void toggleFullscreen()}>
                <Icon name={fullscreen ? 'exitFullscreen' : 'fullscreen'} size={18} />
              </PlayerButton>
            </div>
          </div>
        </div>

        {/* Ready pulse so the frame never looks blank */}
        {!ready && !waiting && !error && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="text-[10px] uppercase tracking-[0.24em]" style={{ color: C.faint }}>
              Preparing stream
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

function PlayerButton({
  children,
  label,
  onClick,
  emphasized = false,
  active = false,
  className,
}: {
  children: ReactNode
  label: string
  onClick: () => void
  emphasized?: boolean
  active?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors md:h-9 md:w-9 ${
        className ?? ''
      }`}
      style={{
        background: emphasized
          ? 'rgba(255,255,255,0.14)'
          : active
            ? 'rgba(255,255,255,0.16)'
            : 'transparent',
        color: '#ffffff',
        border: emphasized ? '1px solid rgba(255,255,255,0.22)' : '1px solid transparent',
      }}
    >
      {children}
    </button>
  )
}
