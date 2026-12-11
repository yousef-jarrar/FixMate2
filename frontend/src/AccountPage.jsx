import siteStyles from './site/site.module.css'
import useSiteLanguage from './shared/useSiteLanguage'
import { Link, useLocation } from 'react-router-dom'
import useAuth from './useAuth'
import AccountEntryArtwork from './account/AccountEntryArtwork'
import Brand from './shared/Brand'
import accountEntryStyles from './account/account-entry.module.css'
import authStyles from './App.module.css'

export default function AccountPage() {
  const { t, direction, language } = useSiteLanguage()
  const { checking, user, busy, error, sessionAvailable, handleSignIn, handleSignOut } = useAuth()
  const { state } = useLocation()

  return (
    <div className={checking || user ? `${authStyles['auth-layout']} ${siteStyles['auth-layout']}` : `${siteStyles['site-wrap']} ${accountEntryStyles['account-entry']} ${accountEntryStyles['account-entry-login']}`} dir={direction} lang={language}>
      {!checking && !user && <AccountEntryArtwork />}
      <section className={`${authStyles['auth-card']} ${accountEntryStyles['auth-card']} ${siteStyles['auth-card']}`} aria-busy={checking || busy}>
        <Brand className={`${authStyles['auth-brand']} ${accountEntryStyles['auth-brand']}`} size={31} />
        {checking ? (
          <p role="status">{t('Checking your session.')}</p>
        ) : user ? (
          <>
            <h1>{user.first_name} {user.last_name}</h1>
            <p>{user.email}</p>
            {['customer', 'vendor'].includes(user.role) && (
              <Link className={`${authStyles['auth-link']} ${accountEntryStyles['auth-link']}`} to="/technician-application">{t("Technician application")}</Link>
            )}
            <button type="button" onClick={handleSignOut} disabled={busy}>
              {t(busy ? 'Signing out.' : 'Sign out')}
            </button>
          </>
        ) : (
          <>
            <h1>{t('Sign in')}</h1>
            {state?.registered && <p className={accountEntryStyles['account-entry-status']} role="status">{t(state.technicianRequested
              ? 'Account created and technician application submitted. Sign in to track its status.'
              : 'Account created. Sign in to continue.')}</p>}
            {sessionAvailable && (
              <form onSubmit={handleSignIn}>
                <label>
                  {t('Email')}
                  <input name="email" type="email" autoComplete="username" required />
                </label>
                <label>
                  {t('Password')}
                  <input name="password" type="password" autoComplete="current-password" required />
                </label>
                <label className={authStyles['auth-remember']}>
                  <input name="remember" type="checkbox" />
                  {t('Remember me')}
                </label>
                <button type="submit" disabled={busy}>{t(busy ? 'Signing in.' : 'Sign in')}</button>
              </form>
            )}
            <Link className={`${authStyles['auth-link']} ${accountEntryStyles['auth-link']}`} to="/register" state={{ returnTo: state?.returnTo }}>{t('Create an account')}</Link>
          </>
        )}
        {error && <p className={`${authStyles['auth-error']} ${accountEntryStyles['auth-error']}`} role="alert">{t(error)}</p>}
      </section>
    </div>
  )
}
