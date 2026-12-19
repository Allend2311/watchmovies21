import { useEffect, useRef, useState } from "react"
import { useAuth } from "../lib/auth-context"
import type { VerificationKind } from "../lib/auth"
import { C } from "../lib/theme"

interface Props {
  token: string
  /** `token` for our signed links, `access_token` for legacy Supabase ones. */
  kind?: VerificationKind
  onDone: () => void
}

/**
 * Callback screen for the signup confirmation link. Our emails carry
 * `#verify=<signed token>`; the older Supabase fragment
 * (`#access_token=…&type=signup`) is still handled so existing messages work.
 * Either way the token is exchanged for a local session, so the new account
 * lands signed in.
 */
export function VerifyEmailScreen({ token, kind = "token", onDone }: Props) {
  const { verifyEmail } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  useEffect(() => {
    let cancelled = false

    verifyEmail(token, kind)
      .then(() => {
        if (!cancelled) onDoneRef.current()
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setError(
          reason instanceof Error
            ? reason.message
            : "This verification link is invalid or has expired.",
        )
      })

    return () => {
      cancelled = true
    }
  }, [token, kind, verifyEmail])

  return (
    <div className="wash flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-[420px]">
        <div className="mb-6 flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-xl"
            style={{ background: C.ink, color: C.bg }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5,3 19,12 5,21" />
            </svg>
          </span>
          <span
            className="text-[18px] tracking-tight"
            style={{
              fontFamily: "'Inter Tight', sans-serif",
              fontWeight: 600,
              color: C.ink,
            }}
          >
            cinéma<span style={{ color: C.ember }}>.</span>
          </span>
        </div>

        <div
          className="rounded-3xl p-6 text-center sm:p-8"
          style={{
            background: C.surface,
            border: `1px solid ${C.border}`,
            boxShadow: C.shadow,
          }}
        >
          <h1
            className="mb-2 text-[24px]"
            style={{
              fontFamily: "'Inter Tight', sans-serif",
              fontWeight: 600,
              letterSpacing: "-0.035em",
              color: C.ink,
            }}
          >
            {error ? "This link didn't work" : "Confirming your email"}
          </h1>

          {error ? (
            <>
              <p
                role="alert"
                className="mb-5 rounded-xl px-3.5 py-2.5 text-[12px] leading-relaxed"
                style={{
                  background: C.dangerSoft,
                  border: `1px solid ${C.dangerBorder}`,
                  color: C.danger,
                }}
              >
                {error}
              </p>
              <button
                type="button"
                onClick={onDone}
                className="w-full rounded-xl px-5 py-3.5 text-[13px] font-medium"
                style={{ background: C.ink, color: C.bg }}
              >
                Back to sign in
              </button>
            </>
          ) : (
            <>
              <p className="mb-6 text-[12px] leading-relaxed" style={{ color: C.muted }}>
                Hang tight, this only takes a moment.
              </p>
              <span
                className="mx-auto inline-block h-5 w-5 rounded-full"
                style={{
                  border: "2px solid rgba(255,255,255,0.14)",
                  borderTopColor: C.ember,
                  animation: "spin 0.8s linear infinite",
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
