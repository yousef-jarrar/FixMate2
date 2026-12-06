import { Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useAuth from '../useAuth'
import SiteLanguageButton from '../shared/SiteLanguageButton'
import useSiteLanguage from '../shared/useSiteLanguage'
import useAdminQuery from '../admin/useAdminQuery'
import RouteLoading from '../shared/RouteLoading'
import staticImage from '../shared/staticImage'
import HomeAccountLinks from './HomeAccountLinks'
import './site.css'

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
  ['FixMate', [['About', '/about'], ['Join as a technician', '/become-vendor']]],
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
  const workspace = pathname.startsWith('/admin/') || pathname === '/vendor' || pathname.startsWith('/vendor/')
  const mobileWorkspace = useSyncExternalStore(subscribeToWorkspaceWidth, isMobileWorkspace)
  const destination = user?.role === 'customer' ? '/profile' : user?.role === 'vendor' ? '/vendor' : '/admin/dashboard'
  const title = t(navigation.find(([, path]) => path === pathname)?.[0]
    ?? primaryNavigation.find(([, path]) => path === pathname)?.[0] ?? accountTitles[pathname] ?? 'FixMate')
  const groups = isHome ? [
    ['Categories', [...(home.data?.categories ?? []).slice(0, 3).map(category => [category.name, '/services?category=' + category.id]), ['See all categories', '/categories']]],
    ['Platform', [['About', '/about'], ['How it works', '/#how-it-works'], ['Join as a technician', '/become-vendor']]],
    ['Help', [['FAQs', '/faq'], ['Contact', '/contact'], ['My account', user ? destination : '/login']]],
  ] : footerGroups

  useEffect(() => {
    document.title = title + ' | FixMate2'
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

  const header = <header className="site-header" onKeyDown={closeOnEscape}>
        <div className="site-wrap site-header-inner">
          <Link className="site-brand" to="/" onClick={() => setOpenMenu(null)}><img src={staticImage('/fixmate/brand-icon.png')} width={35} height={35} alt="" />FixMate<span>2</span></Link>
          <button ref={menu} className="site-menu" type="button" aria-label={t(menuOpen ? 'Close menu' : 'Open menu')} aria-expanded={menuOpen}
            aria-controls="site-navigation" onClick={() => setOpenMenu(menuOpen ? null : pathname)}>
            <AdminIcon name={menuOpen ? 'close' : 'menu'} />
          </button>
          <nav ref={navigationRef} id="site-navigation" className="site-navigation" data-open={menuOpen} aria-label={t('Main navigation')}>
            {primaryNavigation.map(([label, path]) => path.startsWith('/#')
              ? <Link key={path} to={path} onClick={() => setOpenMenu(null)}>{t(label)}</Link>
              : <NavLink key={path} to={path} end={path === '/'} onClick={() => setOpenMenu(null)}>{t(label)}</NavLink>)}
            {!checking && !user && <Link className="site-mobile-nav-link" to="/register" onClick={() => setOpenMenu(null)}>{t('Create account')}</Link>}
            {user?.role === 'customer' && <Link className="site-mobile-nav-link" to="/profile/favorites" onClick={() => setOpenMenu(null)}>{t('Favorites')}</Link>}
          </nav>
          <div className="site-auth">
            <SiteLanguageButton className="site-language" />
            <button type="button" className="site-home-icon" title={t(theme === 'dark' ? 'Light mode' : 'Dark mode')}
              aria-label={t(theme === 'dark' ? 'Light mode' : 'Dark mode')} onClick={toggleTheme}>
              <AdminIcon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
            </button>
            {checking ? null : user ? <HomeAccountLinks destination={destination} /> : (
              <><Link to="/login">{t('Sign in')}</Link><Link className="site-button site-desktop-register" to="/register">{t('Create account')}</Link></>
            )}
          </div>
        </div>
      </header>

  if (workspace) return <>
    {!mobileWorkspace && <div className="site site-chrome" data-home-theme={theme} lang={language} dir={direction}>{header}</div>}
    <Suspense fallback={<RouteLoading />}><Outlet context={{ mobileWorkspace, siteLinks: primaryNavigation }} /><RouteScroll /></Suspense>
  </>

  return (
    <div className={isHome ? 'site site-home' : 'site'} data-home-theme={theme} lang={language} dir={direction}>
      <a className="site-skip" href="#site-main">{t('Skip to main content')}</a>
      <div className="site-home-utility"><div className="site-wrap">
        <span><span aria-hidden="true">◈</span> {t('Home maintenance in Jordan')}</span>
        <Link to="/contact">{t('Help and contact')} <AdminIcon name="next" size={14} /></Link>
      </div></div>
      {header}
      <main id="site-main" tabIndex={-1}>
        <Suspense fallback={isHome ? <div className="site-home-loading">
          <div className="site-hero"><span className="site-sr-label" role="status">{t('Loading.')}</span></div>
        </div> : <RouteLoading />}><Outlet context={home} /><RouteScroll /></Suspense>
      </main>
      <footer className="site-footer">
        <div className="site-wrap site-footer-inner">
          <div>
            <Link className="site-brand" to="/"><img src={staticImage('/fixmate/brand-icon.png')} width={32} height={32} alt="" />FixMate<span>2</span></Link>
            <p>{t(isHome ? 'Book home repairs and keep track of every request.' : 'Home maintenance services in Jordan.')}</p>
          </div>
          {groups.map(([label, links]) => <nav key={label} aria-label={t(label)}>
            <strong>{t(label)}</strong>
            {links.map(([name, path]) => <Link key={path} to={path}>{t(name)}</Link>)}
          </nav>)}
        </div>
      </footer>
      <nav className="site-home-bottom-nav" aria-label={t('Platform shortcuts')}>
        <NavLink to="/" end>{t('Home')}</NavLink><NavLink to="/categories">{t('Categories')}</NavLink><NavLink to="/technicians">{t('Technicians')}</NavLink>
        {!checking && (!user ? <Link to="/login">{t('Sign in')}</Link> : user.role === 'customer' && <Link to="/become-vendor">{t('Join as a technician')}</Link>)}
      </nav>
    </div>
  )
}
