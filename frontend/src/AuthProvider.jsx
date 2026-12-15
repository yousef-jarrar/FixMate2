import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { currentUser, signIn, signOut } from './api/auth'
import { AuthContext } from './useAuth'

export default function AuthProvider({ children }) {
  const { pathname } = useLocation()
  const admin = /^\/admin(?:\/|$)/i.test(pathname)

  return <SessionProvider key={admin ? 'admin' : 'public'} admin={admin}>{children}</SessionProvider>
}

function SessionProvider({ admin, children }) {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sessionAvailable, setSessionAvailable] = useState(true)

  useEffect(() => {
    const controller = new AbortController()

    async function restoreSession() {
      try {
        const account = await currentUser(admin, controller.signal)
        setUser(!admin && account.role === 'admin' ? null : account)
      } catch (failure) {
        if (controller.signal.aborted) return
        if (failure.response?.status === 403) {
          try {
            await signOut(admin)
          } catch (logoutFailure) {
            if (logoutFailure.response?.status !== 401) {
              setSessionAvailable(false)
              setError('Could not end the inactive session. Reload to try again.')
              return
            }
          }
          setError('Your account is inactive.')
        } else if (failure.response?.status !== 401) {
          setSessionAvailable(false)
          setError('Could not check your session. Reload to try again.')
        }
      } finally {
        if (!controller.signal.aborted) setChecking(false)
      }
    }

    restoreSession()
    return () => controller.abort()
  }, [admin])

  async function handleSignIn(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')

    try {
      await signIn({
        email: form.get('email'),
        password: form.get('password'),
        remember: form.has('remember'),
      }, { admin })
      setUser(await currentUser(admin))
    } catch (failure) {
      const response = failure.response
      if (response?.status === 422) {
        setError(Object.values(response.data.errors ?? {}).flat().join(' ') || 'Check your sign-in details.')
      } else if (response?.status === 429) {
        setError('Too many sign-in attempts. Try again in a minute.')
      } else {
        setError('Could not sign in. Try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleSignOut() {
    setBusy(true)
    setError('')

    try {
      await signOut(admin)
      setUser(null)
    } catch (failure) {
      if (failure.response?.status === 401) {
        setUser(null)
      } else {
        setError('Could not sign out. Try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  const expireSession = useCallback(() => {
    setUser(null)
    setError('Your session ended. Sign in again.')
  }, [])

  function updateUser(fields) {
    setUser(current => current ? { ...current, ...fields } : current)
  }

  const session = { user, checking, busy, error, sessionAvailable, handleSignIn, handleSignOut, expireSession, updateUser }

  return <AuthContext value={session}>{children}</AuthContext>
}
