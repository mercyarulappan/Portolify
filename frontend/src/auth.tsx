import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { apiUrl } from './api'

export type AuthSession = {
  email: string
  name: string
  role: 'admin' | 'user'
  canEdit: boolean
  trial: null | { startedAt: number; expiresAt: number; expired: boolean }
}

type AuthContextValue = {
  session: AuthSession | null
  loading: boolean
  error: string
  refresh: () => Promise<void>
  signIn: () => void
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

async function responseError(response: Response) {
  try {
    const body = await response.json() as { error?: string }
    if (body.error) return body.error
  } catch {
    return `Request failed (${response.status}).`
  }
  return `Request failed (${response.status}).`
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch(apiUrl('/api/session'), { credentials: 'include', cache: 'no-store' })
      if (!response.ok) throw new Error(await responseError(response))
      const payload = await response.json() as { session: AuthSession | null }
      setSession(payload.session)
      setError('')
    } catch (reason) {
      setSession(null)
      setError(reason instanceof Error ? reason.message : 'Could not load sign-in status.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (!session?.trial || session.trial.expired) return
    const timeout = window.setTimeout(() => { void refresh() }, Math.max(0, session.trial.expiresAt - Date.now()))
    return () => window.clearTimeout(timeout)
  }, [session, refresh])

  const signIn = useCallback(() => {
    const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`
    window.location.assign(apiUrl(`/auth/google?returnTo=${encodeURIComponent(returnTo)}`))
  }, [])

  const signOut = useCallback(async () => {
    try {
      const response = await fetch(apiUrl('/api/logout'), { method: 'POST', credentials: 'include' })
      if (!response.ok) throw new Error(await responseError(response))
      setSession(null)
      setError('')
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Could not sign out.'
      setError(message)
      throw new Error(message)
    }
  }, [])

  const value = useMemo(() => ({ session, loading, error, refresh, signIn, signOut }), [session, loading, error, refresh, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
