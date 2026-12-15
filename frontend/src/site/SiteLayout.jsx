import adminStyles from '../admin/admin.module.css'
import brandStyles from '../shared/brand.module.css'
import homeSectionsStyles from './home-sections.module.css'
import { Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useAuth from '../useAuth'
import SiteLanguageButton from '../shared/SiteLanguageButton'
import useSiteLanguage from '../shared/useSiteLanguage'
import useAdminQuery from '../admin/useAdminQuery'
import RouteLoading from '../shared/RouteLoading'
import Brand from '../shared/Brand'
import HomeAccountLinks from './HomeAccountLinks'
import siteStyles from './site.module.css'

const navigation = [
  ['Home', '/'],
  ['Services', '/services'],
  ['Categories', '/categories'],
  ['Technicians', '/technicians'],
  ['AI diagnosis', '/diagnosis'],
  ['Quick repair', '/nearby'],
]

const footerGroups = [
  ['Services', navigation.slice(1)],
  ['Help', [['How it works', '/how-it-works'], ['FAQs', '/faq'], ['Contact', '/contact']]],
  ['Tekram', [['About', '/about'], ['Join as a technician', '/become-vendor']]],
]

const primaryNavigation = [
  ['Home', '/'],
  ['About', '/about'],
  ['Service categories', '/categories'],
  ['Services', '/services'],
  ['How it works', '/#how-it-works'],
  ['Contact', '/contact'],
  ['Quick repair', '/nearby'],
]

const accountTitles = {
  '/login': 'Sign in',
  '/admin/login': 'Administrator sign-in',
  '/register': 'Create an account',
  '/vendor/account': 'Technician account',
  '/vendor/account/personal': 'Personal details',
}

const mobileWorkspaceQuery = '(max-width: 800px)'

function subscribeToWorkspaceWidth(onChange) {
  const query = matchMedia(mobileWorkspaceQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

const isMobileWorkspace = () => matchMedia(mobileWorkspaceQuery).matches

function RouteScroll() {
  const { pathname, hash } = useLocation()
  useLayoutEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export default function SiteLayout() {
  const { user, checking, expireSession } = useAuth()
  const { language, direction, t } = useSiteLanguage()
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  const home = useAdminQuery(isHome ? '/api/site/home' : null, expireSession)
  const [theme, setTheme] = useState(() => localStorage.getItem('fixmate-home-theme') === 'dark' ? 'dark' : 'light')
  const [openMenu, setOpenMenu] = useState(null)
  const menu = useRef(null)
  const navigationRef = useRef(null)
  const menuOpen = openMenu === pathname
  const adminLogin = /^\/admin\/login\/?$/i.test(pathname)
  const adminWorkspace = !adminLogin && /^\/admin(?:\/|$)/i.test(pathname)
  const workspace = adminWorkspace || pathname === '/vendor' || pathname.startsWith('/vendor/')
  const mobileWorkspace = useSyncExternalStore(subscribeToWorkspaceWidth, isMobileWorkspace)
  const publicUser = user?.role === 'admin' ? null : user
  const destination = publicUser?.role === 'vendor' ? '/vendor' : '/profile'
  const pageTitle = navigation.find(([, path]) => path === pathname)?.[0]
    ?? primaryNavigation.find(([, path]) => path === pathname)?.[0] ?? accountTitles[adminLogin ? '/admin/login' : pathname]
    ?? (workspace ? (adminWorkspace ? 'Admin dashboard' : 'Technician workspace') : null)
  const brandName = t('Tekram')
  const title = pageTitle ? t(pageTitle) + ' | ' + brandName : brandName
  const groups = isHome ? [
    ['Categories', [...(home.data?.categories ?? []).slice(0, 3).map(category => [category.name, '/services?category=' + category.id]), ['See all categories', '/categories']]],
    ['Platform', [['About', '/about'], ['How it works', '/#how-it-works'], ['Join as a technician', '/become-vendor']]],
    ['Help', [['FAQs', '/faq'], ['Contact', '/contact'], ['My account', publicUser ? destination : '/login']]],
  ] : footerGroups

  useEffect(() => {
    document.title = title
  }, [title])

  useEffect(() => {
    if (!menuOpen) return
    function dismiss(event) {
      if (!navigationRef.current?.contains(event.target) && !menu.current?.contains(event.target)) setOpenMenu(null)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [menuOpen])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    localStorage.setItem('fixmate-home-theme', next)
  }

  function closeOnEscape(event) {
    if (event.key !== 'Escape' || !menuOpen) return
    setOpenMenu(null)
    menu.current?.focus()
  }

  const header = <header className={`${brandStyles['site-header']} ${siteStyles['site-header']}`} onKeyDown={closeOnEscape}>
        <div className={`${siteStyles['site-wrap']} ${siteStyles['site-header-inner']}`}>
          <Brand className={siteStyles['site-brand']} size={35} onClick={() => setOpenMenu(null)} />
          <button ref={menu} className={siteStyles['site-menu']} type="button" aria-label={t(menuOpen ? 'Close menu' : 'Open menu')} aria-expanded={menuOpen}
            aria-controls="site-navigation" onClick={() => setOpenMenu(menuOpen ? null : pathname)}>
            <AdminIcon name={menuOpen ? 'close' : 'menu'} />
          </button>
          <nav ref={navigationRef} id="site-navigation" className={siteStyles['site-navigation']} data-open={menuOpen} aria-label={t('Main navigation')}>
            {primaryNavigation.map(([label, path]) => path.startsWith('/#')
              ? <Link key={path} to={path} onClick={() => setOpenMenu(null)}>{t(label)}</Link>
              : <NavLink key={path} to={path} end={path === '/'} onClick={() => setOpenMenu(null)}>{t(label)}</NavLink>)}
            {!checking && !publicUser && <Link className={siteStyles['site-mobile-nav-link']} to="/register" onClick={() => setOpenMenu(null)}>{t('Create account')}</Link>}
            {publicUser?.role === 'customer' && <Link className={siteStyles['site-mobile-nav-link']} to="/profile/favorites" onClick={() => setOpenMenu(null)}>{t('Favorites')}</Link>}
          </nav>
          <div className={siteStyles['site-auth']}>
            <SiteLanguageButton className={siteStyles['site-language']} />
            <button type="button" className={`${adminStyles['site-home-icon']} ${siteStyles['site-home-icon']}`} title={t(theme === 'dark' ? 'Light mode' : 'Dark mode')}
              aria-label={t(theme === 'dark' ? 'Light mode' : 'Dark mode')} onClick={toggleTheme}>
              <AdminIcon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
            </button>
            {checking ? null : publicUser ? <HomeAccountLinks destination={destination} /> : (
              <><Link to="/login">{t('Sign in')}</Link><Link className={`${siteStyles['site-button']} ${siteStyles['site-desktop-register']}`} data-site-button="" to="/register">{t('Create account')}</Link></>
            )}
          </div>
        </div>
      </header>

  if (adminLogin) return (
    <div data-site-shell="" data-home-theme={theme} lang={language} dir={direction}>
      <div className={siteStyles['site-wrap']}>
        <SiteLanguageButton className={siteStyles['site-language']} />
      </div>
      <main>
        <Suspense fallback={<RouteLoading />}>
          <Outlet /><RouteScroll />
        </Suspense>
      </main>
    </div>
  )

  if (workspace) return <Suspense fallback={<RouteLoading />}>
    <Outlet context={{ mobileWorkspace, siteLinks: primaryNavigation }} />
    <RouteScroll />
  </Suspense>

  return (
    <div data-site-shell="" data-site-home={isHome ? '' : undefined} data-home-theme={theme} lang={language} dir={direction}>
      <a className={siteStyles['site-skip']} href="#site-main">{t('Skip to main content')}</a>
      <div className={siteStyles['site-home-utility']}><div className={siteStyles['site-wrap']}>
        <span><span aria-hidden="true">◈</span> {t('Home maintenance in Jordan')}</span>
        <Link to="/contact">{t('Help and contact')} <AdminIcon name="next" size={14} /></Link>
      </div></div>
      {header}
      <main id="site-main" tabIndex={-1}>
        <Suspense fallback={isHome ? <div className={siteStyles['site-home-loading']}>
          <div className={siteStyles['site-hero']}><span className={`${homeSectionsStyles['site-sr-label']} ${siteStyles['site-sr-label']}`} role="status">{t('Loading.')}</span></div>
        </div> : <RouteLoading />}><Outlet context={home} /><RouteScroll /></Suspense>
      </main>
      <footer className={`${brandStyles['site-footer']} ${siteStyles['site-footer']}`}>
        <div className={`${siteStyles['site-wrap']} ${siteStyles['site-footer-inner']}`}>
          <div>
            <Brand className={siteStyles['site-brand']} size={32} />
            <p>{t(isHome ? 'Book home repairs and keep track of every request.' : 'Home maintenance services in Jordan.')}</p>
          </div>
          {groups.map(([label, links]) => <nav key={label} aria-label={t(label)}>
            <strong>{t(label)}</strong>
            {links.map(([name, path]) => <Link key={path} to={path}>{t(name)}</Link>)}
          </nav>)}
        </div>
      </footer>
      <nav className={siteStyles['site-home-bottom-nav']} aria-label={t('Platform shortcuts')}>
        <NavLink to="/" end>{t('Home')}</NavLink><NavLink to="/categories">{t('Categories')}</NavLink><NavLink to="/technicians">{t('Technicians')}</NavLink>
        {!checking && (!publicUser ? <Link to="/login">{t('Sign in')}</Link> : publicUser.role === 'customer' && <Link to="/become-vendor">{t('Join as a technician')}</Link>)}
      </nav>
    </div>
  )
}
