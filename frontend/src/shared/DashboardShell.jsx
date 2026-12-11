import vendorServicesStyles from '../vendor/vendor-services.module.css'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useOutletContext } from 'react-router-dom'
import useAuth from '../useAuth'
import { useAdminLocale } from '../admin/adminLocale'
import AdminIcon from '../admin/shared/AdminIcon'
import AdminIconAction from '../admin/shared/AdminIconAction'
import RouteLoading from './RouteLoading'
import SiteLanguageButton from './SiteLanguageButton'
import HomeAccountLinks from '../site/HomeAccountLinks'
import Brand from './Brand'
import adminStyles from '../admin/admin.module.css'
import dashboardThemeStyles from './dashboard-theme.module.css'

const themeKey = 'fixmate-admin-theme'

export default function DashboardShell({ brandTo, sidebarId, menuLabel, sidebar }) {
  const { user, error } = useAuth()
  const { language, t } = useAdminLocale()
  const { mobileWorkspace, siteLinks } = useOutletContext()
  const { key: routeKey } = useLocation()
  const [sidebarRoute, setSidebarRoute] = useState(null)
  const menuToggle = useRef(null)
  const sidebarOpen = mobileWorkspace && sidebarRoute === routeKey
  const [dark, setDark] = useState(() => localStorage.getItem(themeKey) === 'dark')

  function toggleTheme() {
    setDark(!dark)
    localStorage.setItem(themeKey, dark ? 'light' : 'dark')
  }

  const closeSidebar = () => setSidebarRoute(null)

  useEffect(() => {
    if (!sidebarOpen) return
    function dismiss(event) {
      if (!menuToggle.current?.contains(event.target) && !document.getElementById(sidebarId)?.contains(event.target)) setSidebarRoute(null)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [sidebarId, sidebarOpen])

  function closeOnEscape(event) {
    if (event.key !== 'Escape' || !sidebarOpen) return
    closeSidebar()
    menuToggle.current?.querySelector('button')?.focus()
  }

  const preferences = <>
    <SiteLanguageButton className={adminStyles['dashboard-language']} />
    <AdminIconAction icon={dark ? 'sun' : 'moon'} label={dark ? 'Light mode' : 'Dark mode'} aria-pressed={dark} onClick={toggleTheme} />
  </>

  const mobileLinks = mobileWorkspace && <div className={`${adminStyles['dashboard-nav-group']} dashboard-mobile-site-links`}>
    <p>{t('Main navigation')}</p>
    {siteLinks.map(([label, path]) => <Link key={path} to={path} onClick={closeSidebar}>{t(label)}</Link>)}
    <div className={adminStyles['dashboard-mobile-preferences']}>{preferences}</div>
  </div>

  const brandLink = <Brand className={`${adminStyles['admin-brand']} ${dashboardThemeStyles['admin-brand']}`} to={brandTo} onClick={closeSidebar} />

  return (
    <div className={dashboardThemeStyles['dashboard-theme']} data-dashboard-shell="" lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'} data-theme={dark ? 'dark' : 'light'} onKeyDown={closeOnEscape}>
      <a className={adminStyles['dashboard-skip']} href="#dashboard-content">{t('Skip to main content')}</a>
      <header className={`${adminStyles['admin-topbar']} ${dashboardThemeStyles['admin-topbar']}`}>
        <div className={adminStyles['admin-topbar-inner']}>
          {mobileWorkspace ? (
            <div className={`${adminStyles['dashboard-mobile-brand']} ${dashboardThemeStyles['dashboard-mobile-brand']}`}>
              <span ref={menuToggle}><AdminIconAction icon={sidebarOpen ? 'close' : 'menu'} label={sidebarOpen ? 'Close menu' : menuLabel}
                aria-controls={sidebarId} aria-expanded={sidebarOpen} onClick={() => setSidebarRoute(sidebarOpen ? null : routeKey)} /></span>
              {brandLink}
            </div>
          ) : <Link className={adminStyles['dashboard-site-link']} to="/"><AdminIcon name="home" size={18} />{t('Main website')}</Link>}
          <div className={adminStyles['admin-topbar-actions']}>
            {!mobileWorkspace && preferences}
            <div className={adminStyles['dashboard-account-links']}>
              <HomeAccountLinks destination={user.role === 'vendor' ? '/vendor/account' : brandTo} />
            </div>
          </div>
        </div>
      </header>
      <div className={`${adminStyles['admin-shell']} ${dashboardThemeStyles['admin-shell']}`} data-sidebar-open={sidebarOpen}>
        {sidebar(closeSidebar, <div className={dashboardThemeStyles['dashboard-sidebar-brand']}>{brandLink}</div>, mobileLinks)}
        <main id="dashboard-content" className={user.role === 'vendor' ? `${adminStyles['dashboard-main']} ${dashboardThemeStyles['dashboard-main']} ${vendorServicesStyles['vendor-workspace']}` : `${adminStyles['dashboard-main']} ${dashboardThemeStyles['dashboard-main']}`} tabIndex={-1}>
          {error && <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="alert">{error}</p>}
          <Suspense fallback={<RouteLoading />}><Outlet /></Suspense>
        </main>
      </div>
    </div>
  )
}
