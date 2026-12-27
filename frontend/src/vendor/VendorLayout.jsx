import adminStyles from '../admin/admin.module.css'
import brandStyles from '../shared/brand.module.css'
import dashboardThemeStyles from '../shared/dashboard-theme.module.css'
import { NavLink } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import DashboardShell from '../shared/DashboardShell'
import useSiteLanguage from '../shared/useSiteLanguage'

const navigation = [
  ['', [['Overview', '/vendor', 'overview']]],
  ['Operations', [
    ['My services', '/vendor/services', 'services'],
    ['Bookings', '/vendor/bookings', 'bookings'],
    ['Availability', '/vendor/availability', 'applications'],
    ['Quick repairs', '/vendor/dispatch', 'tool'],
    ['Service coverage', '/vendor/coverage', 'categories'],
    ['Portfolio', '/vendor/portfolio', 'archive'],
    ['Notifications', '/vendor/notifications', 'bell'],
    ['Messages', '/vendor/messages', 'messages'],
  ]],
  ['Finance', [['Earnings', '/vendor/wallet', 'wallet']]],
  ['Account', [
    ['Technician account', '/vendor/account', 'users'],
    ['Personal details', '/vendor/account/personal', 'edit'],
  ]],
]

function VendorSidebar({ onNavigate, brand, mobileLinks, toggle }) {
  const { t } = useSiteLanguage()
  return (
    <nav id="vendor-sidebar" data-workspace-nav="" className={`${adminStyles['dashboard-sidebar']} ${brandStyles['dashboard-sidebar']} ${dashboardThemeStyles['dashboard-sidebar']}`} aria-label={t('Technician workspace')}>
      <div className={dashboardThemeStyles.railHead}>{brand}{toggle}</div>
      {navigation.map(([title, links]) => (
        <div className={adminStyles['dashboard-nav-group']} key={title}>
          {title && <p>{t(title)}</p>}
          {links.map(([label, path, icon]) => (
            <NavLink key={path} to={path} title={t(label)} aria-label={t(label)} end onClick={onNavigate}>
              <AdminIcon name={icon} size={18} />
              <span>{t(label)}</span>
            </NavLink>
          ))}
        </div>
      ))}
      {mobileLinks}
    </nav>
  )
}

export default function VendorLayout() {
  return <DashboardShell brandTo="/vendor" sidebarId="vendor-sidebar" menuLabel="Technician sections"
    sidebar={(onNavigate, brand, mobileLinks, toggle) => <VendorSidebar onNavigate={onNavigate} brand={brand} mobileLinks={mobileLinks} toggle={toggle} />} />
}
