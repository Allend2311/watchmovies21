export interface Account {
  id: string
  email: string
  name: string
  avatarUrl: string | null
  createdAt: string
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
    this.name = "ApiError"
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  })

  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : `Request failed (${response.status} ${response.statusText}). Please try again.`
    throw new ApiError(response.status, message)
  }

  return payload as T
}

export const authApi = {
  me: () => request<{ user: Account }>("/auth/me"),
  register: (input: { name: string; email: string; password: string }) =>
    request<{
      user?: Account
      confirmationRequired?: boolean
      /** Dev only: returned when no real mail provider is configured. */
      verificationUrl?: string
    }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  login: (input: { email: string; password: string }) =>
    request<{ user: Account }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  logout: () => request<{ ok: true }>("/auth/logout", { method: "POST" }),
  updateProfile: (input: { name: string }) =>
    request<{ user: Account }>("/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
  uploadAvatar: (dataUrl: string) =>
    request<{ user: Account }>("/auth/avatar", {
      method: "POST",
      body: JSON.stringify({ dataUrl }),
    }),
  removeAvatar: () =>
    request<{ user: Account }>("/auth/avatar", { method: "DELETE" }),
  resendVerification: (email: string) =>
    request<{ ok: true }>("/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  verifyEmail: (token: string, kind: VerificationKind = "token") =>
    request<{ user: Account }>("/auth/verify", {
      method: "POST",
      body: JSON.stringify(
        kind === "access_token" ? { access_token: token } : { token },
      ),
    }),
}

/** Our signed confirmation link, or a legacy Supabase one. */
export type VerificationKind = "token" | "access_token"

const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"]
const AVATAR_MAX_BYTES = 3 * 1024 * 1024

/** Reads a picked image into a data URL, validating type and size first. */
export function readAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!AVATAR_TYPES.includes(file.type)) {
      reject(new Error("Use a PNG, JPEG, WebP or GIF image."))
      return
    }
    if (file.size > AVATAR_MAX_BYTES) {
      reject(new Error("Images must be 3 MB or smaller."))
      return
    }

    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error("Could not read that image."))
    reader.readAsDataURL(file)
  })
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}
