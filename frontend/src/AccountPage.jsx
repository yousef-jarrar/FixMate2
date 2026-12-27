import siteStyles from './site/site.module.css'
import useSiteLanguage from './shared/useSiteLanguage'
import { Link, useLocation } from 'react-router-dom'
import useAuth from './useAuth'
import AccountEntryArtwork from './account/AccountEntryArtwork'
import PasswordField from './account/PasswordField'
import accountEntryStyles from './account/account-entry.module.css'
import authStyles from './App.module.css'

export default function AccountPage({ admin = false }) {
  const { t, direction, language } = useSiteLanguage()
  const { checking, busy, error, sessionAvailable, handleSignIn } = useAuth()
  const { state } = useLocation()

  function enableManualEntry(event) {
    if (admin) event.currentTarget.readOnly = false
  }

  function submit(event) {
    if (admin) {
      const { email, password } = event.currentTarget.elements
      const empty = [email, password].find(field => !field.value)
      if (empty) {
        event.preventDefault()
        empty.focus()
        empty.reportValidity()
        return
      }
    }

    return handleSignIn(event)
  }

  return (
    <div className={checking ? `${authStyles['auth-layout']} ${siteStyles['auth-layout']}` : `${siteStyles['site-wrap']} ${accountEntryStyles['account-entry']} ${accountEntryStyles['account-entry-login']}`} dir={direction} lang={language}>
      {!checking && <AccountEntryArtwork admin={admin} />}
      <section className={`${authStyles['auth-card']} ${accountEntryStyles['auth-card']} ${siteStyles['auth-card']}`} aria-busy={checking || busy}>
        {checking ? (
          <p role="status">{t('Checking your session.')}</p>
        ) : (
          <>
            {!admin && <span className={accountEntryStyles.welcome}>{t('Welcome back')}</span>}
            <h1>{t(admin ? 'Administrator sign-in' : 'Sign in')}</h1>
            {admin && <p>{t('Sign in with an active administrator account.')}</p>}
            {!admin && state?.registered && <p className={accountEntryStyles['account-entry-status']} role="status">{t(state.technicianRequested
              ? 'Account created and technician application submitted. Sign in to track its status.'
              : 'Account created. Sign in to continue.')}</p>}
            {sessionAvailable && (
              <form key={admin ? 'admin-sign-in' : 'site-sign-in'} onSubmit={submit} autoComplete={admin ? 'off' : undefined}>
                <label>
                  {t('Email')}
                  <input name="email" type="email" dir="ltr" placeholder={admin ? undefined : 'name@example.com'} autoComplete={admin ? 'off' : 'username'} readOnly={admin} onFocus={enableManualEntry} required />
                </label>
                <PasswordField label={t('Password')} name="password" autoComplete={admin ? 'new-password' : 'current-password'} readOnly={admin} onFocus={enableManualEntry} required />
                <label className={authStyles['auth-remember']}>
                  <input name="remember" type="checkbox" />
                  {t('Remember me')}
                </label>
                <button type="submit" disabled={busy}>{t(busy ? 'Signing in.' : 'Sign in')}</button>
              </form>
            )}
            {!admin && <p className={accountEntryStyles.switcher}>{t('New to Tekram?')} <Link className={`${authStyles['auth-link']} ${accountEntryStyles['auth-link']}`} to="/register" state={{ returnTo: state?.returnTo }}>{t('Create an account')}</Link></p>}
          </>
        )}
        {error && <p className={`${authStyles['auth-error']} ${accountEntryStyles['auth-error']}`} role="alert">{t(error)}</p>}
      </section>
    </div>
  )
}
