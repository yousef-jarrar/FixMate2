import vendorServicesStyles from '../vendor/vendor-services.module.css'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useOutletContext } from 'react-router-dom'
import useAuth from '../useAuth'
import useTheme from './useTheme'
import { useAdminLocale } from '../admin/adminLocale'
import AdminIcon from '../admin/shared/AdminIcon'
import AdminIconAction from '../admin/shared/AdminIconAction'
import RouteLoading from './RouteLoading'
import SiteLanguageButton from './SiteLanguageButton'
import HomeAccountLinks from '../site/HomeAccountLinks'
import Brand from './Brand'
import adminStyles from '../admin/admin.module.css'
import dashboardThemeStyles from './dashboard-theme.module.css'

export default function DashboardShell({ brandTo, sidebarId, menuLabel, sidebar }) {
  const { user, error } = useAuth()
  const { language, t } = useAdminLocale()
  const { mobileWorkspace, siteLinks } = useOutletContext()
  const { key: routeKey } = useLocation()
  const [sidebarRoute, setSidebarRoute] = useState(null)
  const [collapsed, setCollapsed] = useState(false)
  const menuToggle = useRef(null)
  const sidebarOpen = mobileWorkspace && sidebarRoute === routeKey
  const vendor = user.role === 'vendor'
  const expanded = mobileWorkspace ? sidebarOpen : !collapsed
  const [theme, toggleTheme] = useTheme('dashboardTheme')
  const dark = theme === 'dark'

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

  const toggleSidebar = () => mobileWorkspace ? setSidebarRoute(sidebarOpen ? null : routeKey) : setCollapsed(value => !value)
  const toggleLabel = language === 'ar'
    ? (expanded ? 'طي القائمة' : 'توسيع القائمة')
    : (expanded ? 'Collapse sidebar' : 'Expand sidebar')
  const railToggle = <span ref={menuToggle} className={dashboardThemeStyles.railControl}>
    <button type="button" className={dashboardThemeStyles.railToggle} onClick={toggleSidebar}
      aria-expanded={expanded} aria-controls={sidebarId} title={toggleLabel} aria-label={mobileWorkspace ? undefined : toggleLabel}>
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m12 6-6 6 6 6m6-12-6 6 6 6" />
      </svg>
      {mobileWorkspace && (vendor ? (language === 'ar' ? 'أقسام الفني' : 'Technician menu') : t(menuLabel))}
    </button>
  </span>

  const brandLink = <Brand className={`${adminStyles['admin-brand']} ${dashboardThemeStyles['admin-brand']}`} to={brandTo} onClick={closeSidebar} />

  return (
    <div className={dashboardThemeStyles['dashboard-theme']} data-dashboard-shell="" data-admin-workspace={user.role === 'admin' || undefined} data-vendor={vendor || undefined} data-collapsed={!mobileWorkspace && collapsed} lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'} data-theme={dark ? 'dark' : 'light'} onKeyDown={closeOnEscape}>
      <a className={adminStyles['dashboard-skip']} href="#dashboard-content">{t('Skip to main content')}</a>
      <header className={`${adminStyles['admin-topbar']} ${dashboardThemeStyles['admin-topbar']}`}>
        <div className={adminStyles['admin-topbar-inner']}>
          <div className={dashboardThemeStyles.leading}>
            {mobileWorkspace ? brandLink : <Link className={adminStyles['dashboard-site-link']} to="/"><AdminIcon name="home" size={18} />{t('Main website')}</Link>}
          </div>
          <div className={[adminStyles['admin-topbar-actions'], dashboardThemeStyles.tools].join(' ')}>
            {!mobileWorkspace && preferences}
            <div className={adminStyles['dashboard-account-links']}>
              <HomeAccountLinks destination={user.role === 'vendor' ? '/vendor/account' : brandTo} />
            </div>
          </div>
        </div>
      </header>
      <div className={`${adminStyles['admin-shell']} ${dashboardThemeStyles['admin-shell']}`} data-sidebar-open={sidebarOpen}>
        {sidebar(closeSidebar, <div className={dashboardThemeStyles['dashboard-sidebar-brand']}>{brandLink}</div>, mobileLinks, railToggle)}
        <main id="dashboard-content" className={user.role === 'vendor' ? `${adminStyles['dashboard-main']} ${dashboardThemeStyles['dashboard-main']} ${vendorServicesStyles['vendor-workspace']}` : `${adminStyles['dashboard-main']} ${dashboardThemeStyles['dashboard-main']}`} tabIndex={-1}>
          {error && <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="alert">{error}</p>}
          <Suspense fallback={<RouteLoading />}><Outlet /></Suspense>
        </main>
      </div>
    </div>
  )
}
