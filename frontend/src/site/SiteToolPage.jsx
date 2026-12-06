import { Link, useLocation } from 'react-router-dom'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import '../admin/shared/records.css'
import '../customer/customer.css'

export default function SiteToolPage({ title, children }) {
  const { user, checking } = useAuth()
  const { pathname } = useLocation()
  const { t } = useSiteLanguage()
  return <div className="site-wrap site-section site-workspace">
    {checking ? <p role="status">{t('Checking your session.')}</p> : user?.role === 'customer' ? children : <>
      <header className="site-page-heading"><h1>{t(title)}</h1></header>
      <p>{t(user ? 'This tool is available to customers.' : 'Sign in as a customer to continue.')}</p>
      {!user && <Link className="site-button" to="/login" state={{ returnTo: pathname }}>{t('Sign in')}</Link>}
    </>}
  </div>
}
