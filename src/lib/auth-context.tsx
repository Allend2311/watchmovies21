import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { authApi, type Account, type VerificationKind } from "./auth"

interface SignUpResult {
  confirmationRequired: boolean
  /** Dev only, when no mail provider is configured. */
  verificationUrl?: string
}

interface AuthContextValue {
  user: Account | null
  loading: boolean
  signIn: (input: { email: string; password: string }) => Promise<void>
  signUp: (input: {
    name: string
    email: string
    password: string
  }) => Promise<SignUpResult>
  signOut: () => Promise<void>
  updateName: (name: string) => Promise<void>
  uploadAvatar: (dataUrl: string) => Promise<void>
  removeAvatar: () => Promise<void>
  resendVerification: (email: string) => Promise<void>
  verifyEmail: (token: string, kind?: VerificationKind) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Account | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    authApi
      .me()
      .then((result) => {
        if (!cancelled) setUser(result.user)
      })
      .catch(() => {
        if (!cancelled) setUser(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const signIn = useCallback(
    async (input: { email: string; password: string }) => {
      const result = await authApi.login(input)
      setUser(result.user)
    },
    [],
  )

  const signUp = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const result = await authApi.register(input)
      if (result.user) {
        setUser(result.user)
        return { confirmationRequired: false }
      }
      return {
        confirmationRequired: result.confirmationRequired === true,
        verificationUrl: result.verificationUrl,
      }
    },
    [],
  )

  const signOut = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const updateName = useCallback(async (name: string) => {
    const result = await authApi.updateProfile({ name })
    setUser(result.user)
  }, [])

  const uploadAvatar = useCallback(async (dataUrl: string) => {
    const result = await authApi.uploadAvatar(dataUrl)
    setUser(result.user)
  }, [])

  const removeAvatar = useCallback(async () => {
    const result = await authApi.removeAvatar()
    setUser(result.user)
  }, [])

  const resendVerification = useCallback(async (email: string) => {
    await authApi.resendVerification(email)
  }, [])

  const verifyEmail = useCallback(
    async (token: string, kind: VerificationKind = "token") => {
      const result = await authApi.verifyEmail(token, kind)
      setUser(result.user)
    },
    [],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      signIn,
      signUp,
      signOut,
      updateName,
      uploadAvatar,
      removeAvatar,
      resendVerification,
      verifyEmail,
    }),
    [
      user,
      loading,
      signIn,
      signUp,
      signOut,
      updateName,
      uploadAvatar,
      removeAvatar,
      resendVerification,
      verifyEmail,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used inside AuthProvider")
  return context
}
