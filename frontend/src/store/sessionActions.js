import { accountApi } from './accountApi'
import { visitCleared } from './visitSlice'
import { currentUser, signIn, signOut } from '../api/auth'
import { checkStarted, sessionChanged } from './sessionSlice'

export function restoreSession(scope, signal) {
  return async dispatch => {
    const admin = scope === 'admin'
    const update = changes => dispatch(sessionChanged({ scope, changes }))
    dispatch(checkStarted(scope))

    try {
      const account = await currentUser(admin, signal)
      if (!signal.aborted) update({ user: !admin && account.role === 'admin' ? null : account })
    } catch (failure) {
      if (signal.aborted) return
      if (failure.response?.status === 403) {
        try {
          await signOut(admin)
        } catch (logoutFailure) {
          if (signal.aborted) return
          if (logoutFailure.response?.status !== 401) {
            update({ sessionAvailable: false, error: 'Could not end the inactive session. Reload to try again.' })
            return
          }
        }
        if (!signal.aborted) update({ error: 'Your account is inactive.' })
      } else if (failure.response?.status !== 401) {
        update({ sessionAvailable: false, error: 'Could not check your session. Reload to try again.' })
      }
    } finally {
      if (!signal.aborted) update({ checking: false })
    }
  }
}

export function signInSession(scope, credentials) {
  return async dispatch => {
    const admin = scope === 'admin'
    const update = changes => dispatch(sessionChanged({ scope, changes }))
    update({ busy: true, error: '' })

    try {
      await signIn(credentials, { admin })
      const account = await currentUser(admin)
      update({ user: !admin && account.role === 'admin' ? null : account })
    } catch (failure) {
      const response = failure.response
      let error = 'Could not sign in. Try again.'
      if (response?.status === 422) {
        error = Object.values(response.data.errors ?? {}).flat().join(' ') || 'Check your sign-in details.'
      } else if (response?.status === 429) {
        error = 'Too many sign-in attempts. Try again in a minute.'
      }
      update({ error })
    } finally {
      update({ busy: false })
    }
  }
}

export function signOutSession(scope) {
  return async dispatch => {
    const update = changes => dispatch(sessionChanged({ scope, changes }))
    update({ busy: true, error: '' })

    function clearSession() {
      update({ user: null })
      dispatch(accountApi.util.resetApiState())
      if (scope === 'public') dispatch(visitCleared())
    }

    try {
      await signOut(scope === 'admin')
      clearSession()
    } catch (failure) {
      if (failure.response?.status === 401) clearSession()
      else update({ error: 'Could not sign out. Try again.' })
    } finally {
      update({ busy: false })
    }
  }
}
