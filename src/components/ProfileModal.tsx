import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { initials, readAvatarFile } from '../lib/auth'
import { useAuth } from '../lib/auth-context'
import { C } from '../lib/theme'

interface Props {
  onClose: () => void
}

export function ProfileModal({ onClose }: Props) {
  const { user, updateName, uploadAvatar, removeAvatar, signOut } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(user?.name ?? '')
  const [preview, setPreview] = useState<string | null>(null)
  const [savingName, setSavingName] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  if (!user) return null

  const avatar = preview ?? user.avatarUrl
  const dirty = name.trim() !== user.name && name.trim().length > 0

  const saveName = async (event: FormEvent) => {
    event.preventDefault()
    if (!dirty) return

    setError(null)
    setNotice(null)
    setSavingName(true)
    try {
      await updateName(name.trim())
      setNotice('Name updated.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update your name.')
    } finally {
      setSavingName(false)
    }
  }

  const pickFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setError(null)
    setNotice(null)

    let dataUrl: string
    try {
      dataUrl = await readAvatarFile(file)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read that image.')
      return
    }

    setPreview(dataUrl)
    setUploading(true)
    try {
      await uploadAvatar(dataUrl)
      setPreview(null)
      setNotice('Photo updated.')
    } catch (err) {
      setPreview(null)
      setError(err instanceof Error ? err.message : 'Could not upload that photo.')
    } finally {
      setUploading(false)
    }
  }

  const removePhoto = async () => {
    setError(null)
    setNotice(null)
    setRemoving(true)
    try {
      await removeAvatar()
      setPreview(null)
      setNotice('Photo removed.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove that photo.')
    } finally {
      setRemoving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto p-4 pt-16 md:items-center md:pt-4"
      style={{ background: 'rgba(0,0,0,0.62)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-lg animate-fade-up rounded-3xl p-5 md:p-7"
        onClick={event => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Your profile"
        style={{ background: C.surface, border: `1px solid ${C.border}`, boxShadow: C.shadow }}
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2
              className="text-[22px]"
              style={{
                fontFamily: "'Inter Tight', sans-serif",
                fontWeight: 600,
                letterSpacing: '-0.035em',
                color: C.ink,
              }}
            >
              Your profile
            </h2>
            <p className="mt-0.5 text-[12px]" style={{ color: C.muted }}>
              Name and photo for this account.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
            style={{ color: C.muted, border: `1px solid ${C.border}` }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div
          className="mb-6 flex flex-col items-center gap-3 rounded-2xl px-4 py-6 sm:flex-row sm:items-center sm:gap-5"
          style={{ background: C.bg, border: `1px solid ${C.border}` }}
        >
          <div className="relative">
            <span
              className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full text-[26px] font-semibold"
              style={{ background: C.lilac, color: C.ink }}
            >
              {avatar ? (
                <img src={avatar} alt="" className="h-full w-full object-cover" />
              ) : (
                initials(user.name)
              )}
            </span>
            {uploading && (
              <span
                className="absolute inset-0 flex items-center justify-center rounded-full"
                style={{ background: 'rgba(8,8,10,0.72)' }}
              >
                <span
                  className="inline-block h-5 w-5 rounded-full"
                  style={{
                    border: '2px solid rgba(255,255,255,0.15)',
                    borderTopColor: C.ember,
                    animation: 'spin 0.8s linear infinite',
                  }}
                />
              </span>
            )}
          </div>

          <div className="text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="rounded-full px-4 py-2 text-[12px] font-medium transition-colors"
                style={{ background: C.ink, color: C.bg, opacity: uploading ? 0.6 : 1 }}
              >
                {user.avatarUrl || preview ? 'Change photo' : 'Upload photo'}
              </button>

              {(user.avatarUrl || preview) && (
                <button
                  type="button"
                  onClick={removePhoto}
                  disabled={removing || uploading}
                  className="rounded-full px-4 py-2 text-[12px] transition-colors"
                  style={{ color: C.muted, border: `1px solid ${C.border}`, background: C.surface }}
                >
                  {removing ? 'Removing…' : 'Remove'}
                </button>
              )}
            </div>
            <p className="mt-2 text-[11px]" style={{ color: C.faint }}>
              PNG, JPEG, WebP or GIF · up to 3 MB. Hosted on Supabase Storage.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={pickFile}
            />
          </div>
        </div>

        <form onSubmit={saveName} className="space-y-4">
          <label className="block">
            <span
              className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.16em]"
              style={{ color: C.faint }}
            >
              Display name
            </span>
            <input
              type="text"
              value={name}
              onChange={event => setName(event.target.value)}
              maxLength={50}
              className="w-full rounded-xl px-3.5 py-3 text-[13px] outline-none transition-shadow"
              style={{ background: C.bg, border: `1px solid ${C.border}`, color: C.ink }}
              onFocus={event => (event.target.style.boxShadow = '0 0 0 3px rgba(255,90,54,0.2)')}
              onBlur={event => (event.target.style.boxShadow = 'none')}
            />
          </label>

          <label className="block">
            <span
              className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.16em]"
              style={{ color: C.faint }}
            >
              Email
            </span>
            <div className="relative">
              <input
                type="email"
                value={user.email}
                readOnly
                className="w-full rounded-xl px-3.5 py-3 pr-10 text-[13px] outline-none"
                style={{ background: C.bgSoft, border: `1px solid ${C.border}`, color: C.muted }}
              />
              <span
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color: C.dim }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <rect x="4" y="10" width="16" height="10" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>
              </span>
            </div>
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-xl px-3.5 py-2.5 text-[12px] leading-relaxed"
              style={{ background: C.dangerSoft, border: `1px solid ${C.dangerBorder}`, color: C.danger }}
            >
              {error}
            </p>
          )}

          {notice && (
            <p
              className="rounded-xl px-3.5 py-2.5 text-[12px]"
              style={{ background: C.successSoft, border: `1px solid ${C.successBorder}`, color: C.success }}
            >
              {notice}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="submit"
              disabled={!dirty || savingName}
              className="rounded-xl px-5 py-3 text-[12px] font-medium transition-opacity"
              style={{
                background: C.ink,
                color: C.bg,
                opacity: !dirty || savingName ? 0.35 : 1,
                cursor: !dirty || savingName ? 'not-allowed' : 'pointer',
              }}
            >
              {savingName ? 'Saving…' : 'Save changes'}
            </button>

            <button
              type="button"
              onClick={() => void signOut()}
              className="text-[12px] font-medium underline underline-offset-2"
              style={{ color: C.danger }}
            >
              Sign out
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
