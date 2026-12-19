import { useState, type FormEvent } from "react"

import { useAuth } from "../lib/auth-context"

import { C } from "../lib/theme"

type AuthMode = "signin" | "signup"

function AccountScreen({ onGuest }: { onGuest: () => void }) {
  const { signIn, signUp, resendVerification } = useAuth()

  const [mode, setMode] = useState<AuthMode>("signin")

  const [name, setName] = useState("")

  const [email, setEmail] = useState("")

  const [password, setPassword] = useState("")

  const [error, setError] = useState<string | null>(null)

  const [confirmation, setConfirmation] = useState<{
    /** Dev only: set when no mail provider is configured. */
    verificationUrl?: string
  } | null>(null)

  const [resendState, setResendState] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle")

  const [submitting, setSubmitting] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()

    setError(null)

    setConfirmation(null)

    setResendState("idle")

    const trimmedEmail = email.trim()

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setError("Enter a valid email address.")

      return
    }

    if (mode === "signup" && name.trim().length < 2) {
      setError("Please enter your name.")

      return
    }

    if (password.length < 8) {
      setError("Passwords need at least 8 characters.")

      return
    }

    setSubmitting(true)

    try {
      if (mode === "signup") {
        const result = await signUp({
          name: name.trim(),
          email: trimmedEmail,
          password,
        })
        setConfirmation(
          result.confirmationRequired
            ? { verificationUrl: result.verificationUrl }
            : null,
        )
      } else {
        await signIn({ email: trimmedEmail, password })
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  const resend = async () => {
    setResendState("sending")

    try {
      await resendVerification(email.trim())
      setResendState("sent")
    } catch {
      setResendState("error")
    }
  }

  const isDev = import.meta.env.DEV

  const heading = isDev
    ? mode === "signin"
      ? "Developer sign in"
      : "Create developer account"
    : mode === "signin"
      ? "Sign in"
      : "Create your account"

  return (
    <main className="wash flex min-h-screen items-center justify-center px-5 py-10">
      <section
        aria-labelledby="account-auth-title"
        className="w-full max-w-[420px] rounded-3xl p-6 sm:p-8"
        style={{
          background: C.surface,

          border: `1px solid ${C.border}`,

          boxShadow: C.shadow,
        }}
      >
        <div className="mb-7 flex items-center gap-2.5">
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

        <p
          className="mb-2 text-[10px] font-medium uppercase tracking-[0.16em]"
          style={{ color: C.faint }}
        >
          {isDev ? "Local development only" : "Your account"}
        </p>
        <h1
          id="account-auth-title"
          className="mb-2 text-[24px]"
          style={{
            fontFamily: "'Inter Tight', sans-serif",

            fontWeight: 600,

            letterSpacing: "-0.035em",

            color: C.ink,
          }}
        >
          {heading}
        </h1>
        <p
          className="mb-6 text-[12px] leading-relaxed"
          style={{ color: C.muted }}
        >
          {isDev
            ? "Account access is coming soon for visitors. This sign-in is available only in the local development app."
            : "Sign in to sync your watchlist and watch history across devices."}
        </p>

        <form onSubmit={submit} className="space-y-4" noValidate>
          {mode === "signup" && (
            <label className="block">
              <span
                className="mb-1.5 block text-[10px] uppercase tracking-[0.16em]"
                style={{ color: C.faint }}
              >
                Name
              </span>
              <input
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-xl px-3.5 py-3 text-[13px] outline-none"
                style={{
                  background: C.bg,
                  border: `1px solid ${C.border}`,
                  color: C.ink,
                }}
              />
            </label>
          )}

          <label className="block">
            <span
              className="mb-1.5 block text-[10px] uppercase tracking-[0.16em]"
              style={{ color: C.faint }}
            >
              Email
            </span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl px-3.5 py-3 text-[13px] outline-none"
              style={{
                background: C.bg,
                border: `1px solid ${C.border}`,
                color: C.ink,
              }}
            />
          </label>

          <label className="block">
            <span
              className="mb-1.5 block text-[10px] uppercase tracking-[0.16em]"
              style={{ color: C.faint }}
            >
              Password
            </span>
            <input
              type="password"
              autoComplete={
                mode === "signin" ? "current-password" : "new-password"
              }
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl px-3.5 py-3 text-[13px] outline-none"
              style={{
                background: C.bg,
                border: `1px solid ${C.border}`,
                color: C.ink,
              }}
            />
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-xl px-3.5 py-2.5 text-[12px]"
              style={{
                background: C.dangerSoft,
                border: `1px solid ${C.dangerBorder}`,
                color: C.danger,
              }}
            >
              {error}
            </p>
          )}

          {confirmation && (
            <div
              role="status"
              className="rounded-xl px-3.5 py-3 text-[12px] leading-relaxed"
              style={{ background: C.mint, color: C.inkSoft }}
            >
              <p className="mb-2">
                Check <strong>{email.trim()}</strong> to confirm your Cinéma
                account. The link expires in 24 hours.
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                <button
                  type="button"
                  onClick={resend}
                  disabled={resendState === "sending" || resendState === "sent"}
                  className="underline underline-offset-2 disabled:opacity-60"
                >
                  {resendState === "sending"
                    ? "Sending…"
                    : resendState === "sent"
                      ? "Email sent again"
                      : "Resend email"}
                </button>
                {confirmation.verificationUrl && (
                  <a
                    href={confirmation.verificationUrl}
                    className="underline underline-offset-2"
                    style={{ color: C.ink }}
                  >
                    Open the verification link
                  </a>
                )}
              </div>
              {resendState === "error" && (
                <p className="mt-1.5" style={{ color: C.danger }}>
                  Could not resend. Wait a minute and try again.
                </p>
              )}
              {confirmation.verificationUrl && (
                <p className="mt-1.5 text-[11px]" style={{ color: C.faint }}>
                  No mail provider is configured, so the link is shown here
                  instead of being emailed.
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl px-5 py-3.5 text-[13px] font-medium disabled:opacity-60"
            style={{ background: C.ink, color: C.bg }}
          >
            {submitting
              ? "Please wait…"
              : mode === "signin"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[11px]">
          {mode !== "signin" && (
            <button
              type="button"
              onClick={() => {
                setMode("signin")
                setError(null)
                setConfirmation(null)
                setResendState("idle")
              }}
              className="underline underline-offset-2"
              style={{ color: C.muted }}
            >
              Sign in
            </button>
          )}
          {mode !== "signup" && (
            <button
              type="button"
              onClick={() => {
                setMode("signup")
                setError(null)
                setConfirmation(null)
                setResendState("idle")
              }}
              className="underline underline-offset-2"
              style={{ color: C.muted }}
            >
              Create account
            </button>
          )}
        </div>

        {mode === "signin" && (
          <button
            type="button"
            onClick={onGuest}
            className="mt-6 w-full rounded-xl px-5 py-3.5 text-[12px] font-medium transition-colors"
            style={{
              background: C.bgSoft,
              border: `1px solid ${C.border}`,
              color: C.ink,
            }}
          >
            Continue as guest
          </button>
        )}
      </section>
    </main>
  )
}

export function AuthScreen({ onGuest }: { onGuest: () => void }) {
  return <AccountScreen onGuest={onGuest} />
}
