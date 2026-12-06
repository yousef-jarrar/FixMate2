import { NavLink } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import DashboardShell from '../shared/DashboardShell'
import NotificationLink from '../shared/NotificationLink'
import useSiteLanguage from '../shared/useSiteLanguage'
import './vendor-services.css'

const navigation = [
  ['', [['Overview', '/vendor', 'overview']]],
  ['Operations', [
    ['My services', '/vendor/services', 'services'],
    ['Bookings', '/vendor/bookings', 'bookings'],
    ['Availability', '/vendor/availability', 'applications'],
    ['Quick repairs', '/vendor/dispatch', 'tool'],
    ['Service coverage', '/vendor/coverage', 'categories'],
    ['Portfolio', '/vendor/portfolio', 'archive'],
    ['Notifications', '/vendor/notifications', 'messages'],
  ]],
  ['Finance', [['Earnings', '/vendor/wallet', 'wallet']]],
  ['Account', [
    ['Technician account', '/vendor/account', 'users'],
    ['Personal details', '/vendor/account/personal', 'edit'],
  ]],
]

function VendorSidebar({ onNavigate, brand, mobileLinks }) {
  const { t } = useSiteLanguage()
  return (
    <nav id="vendor-sidebar" className="dashboard-sidebar" aria-label="Technician workspace">
      {brand}
      {navigation.map(([title, links]) => (
        <div className="dashboard-nav-group" key={title}>
          {title && <p>{t(title)}</p>}
          {links.map(([label, path, icon]) => (
            <NavLink key={path} to={path} end onClick={onNavigate}>
              <AdminIcon name={icon} size={18} />
              {t(label)}
            </NavLink>
          ))}
        </div>
      ))}
      {mobileLinks}
    </nav>
  )
}

export default function VendorLayout() {
  return <DashboardShell brandTo="/vendor" brand="FixMate2" sidebarId="vendor-sidebar" menuLabel="Technician sections"
    topbarActions={<NotificationLink to="/vendor/notifications" />}
    sidebar={(onNavigate, brand, mobileLinks) => <VendorSidebar onNavigate={onNavigate} brand={brand} mobileLinks={mobileLinks} />} />
}
