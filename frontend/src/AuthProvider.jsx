import { useLayoutEffect } from 'react'
import { useDispatch } from 'react-redux'
import { useLocation } from 'react-router-dom'
import { restoreSession } from './store/sessionActions'
import { sessionScope } from './store/sessionSlice'

export default function AuthProvider({ children }) {
  const { pathname } = useLocation()
  const scope = sessionScope(pathname)

  return <SessionBootstrap key={scope} scope={scope}>{children}</SessionBootstrap>
}

function SessionBootstrap({ scope, children }) {
  const dispatch = useDispatch()

  useLayoutEffect(() => {
    const controller = new AbortController()
    dispatch(restoreSession(scope, controller.signal))
    return () => controller.abort()
  }, [dispatch, scope])

  return children
}
