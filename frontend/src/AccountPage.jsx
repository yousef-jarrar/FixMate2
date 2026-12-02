import useAuth from './useAuth'
import './App.css'

export default function AccountPage() {
  const { checking, user, busy, error, sessionAvailable, handleSignIn, handleSignOut } = useAuth()

  return (
    <div className="auth-layout">
      <main className="auth-card" aria-busy={checking || busy}>
        <p className="auth-brand">FixMate</p>
        {checking ? (
          <p role="status">Checking your session.</p>
        ) : user ? (
          <>
            <h1>{user.first_name} {user.last_name}</h1>
            <p>{user.email}</p>
            <button type="button" onClick={handleSignOut} disabled={busy}>
              {busy ? 'Signing out.' : 'Sign out'}
            </button>
          </>
        ) : (
          <>
            <h1>Sign in</h1>
            {sessionAvailable && (
              <form onSubmit={handleSignIn}>
                <label>
                  Email
                  <input name="email" type="email" autoComplete="username" required />
                </label>
                <label>
                  Password
                  <input name="password" type="password" autoComplete="current-password" required />
                </label>
                <label className="auth-remember">
                  <input name="remember" type="checkbox" />
                  Remember me
                </label>
                <button type="submit" disabled={busy}>{busy ? 'Signing in.' : 'Sign in'}</button>
              </form>
            )}
          </>
        )}
        {error && <p className="auth-error" role="alert">{error}</p>}
      </main>
    </div>
  )
}
