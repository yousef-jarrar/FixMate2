import { accountApi } from './store/accountApi'
import { visitCleared } from './store/visitSlice'
import { useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation } from 'react-router-dom'
import { signInSession, signOutSession } from './store/sessionActions'
import { sessionChanged, sessionScope, userUpdated } from './store/sessionSlice'

export default function useAuth() {
  const { pathname } = useLocation()
  const scope = sessionScope(pathname)
  const session = useSelector(state => state.sessions[scope])
  const dispatch = useDispatch()

  function handleSignIn(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    return dispatch(signInSession(scope, {
      email: form.get('email'),
      password: form.get('password'),
      remember: form.has('remember'),
    }))
  }

  const handleSignOut = useCallback(() => dispatch(signOutSession(scope)), [dispatch, scope])
  const expireSession = useCallback(() => {
    dispatch(sessionChanged({ scope, changes: { user: null, error: 'Your session ended. Sign in again.' } }))
    dispatch(accountApi.util.resetApiState())
    if (scope === 'public') dispatch(visitCleared())
  }, [dispatch, scope])
  const updateUser = useCallback(fields => dispatch(userUpdated({ scope, fields })), [dispatch, scope])

  return { ...session, handleSignIn, handleSignOut, expireSession, updateUser }
}
