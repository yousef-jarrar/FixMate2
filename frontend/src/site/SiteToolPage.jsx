import checkoutStyles from '../customer/checkout.module.css'
import siteStyles from './site.module.css'
import { Link, useLocation } from 'react-router-dom'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'

export default function SiteToolPage({ title, children }) {
  const { user, checking } = useAuth()
  const { pathname } = useLocation()
  const { t } = useSiteLanguage()
  return <div className={`${siteStyles['site-wrap']} ${siteStyles['site-section']} ${checkoutStyles['site-workspace']} ${siteStyles['site-workspace']}`}>
    {checking ? <p role="status">{t('Checking your session.')}</p> : user?.role === 'customer' ? children : <>
      <header className={siteStyles['site-page-heading']}><h1>{t(title)}</h1></header>
      <p>{t(user ? 'This tool is available to customers.' : 'Sign in as a customer to continue.')}</p>
      {!user && <Link className={siteStyles['site-button']} data-site-button="" to="/login" state={{ returnTo: pathname }}>{t('Sign in')}</Link>}
    </>}
  </div>
}
