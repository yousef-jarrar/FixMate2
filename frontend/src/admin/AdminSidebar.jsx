import { NavLink } from 'react-router-dom'
import AdminIcon from './shared/AdminIcon'

const navigation = [
  ['', [
    ['Overview', '/admin/dashboard', 'overview'],
  ]],
  ['Users', [
    ['Users', '/admin/Users', 'users'],
    ['Technician applications', '/admin/admin-applications', 'applications'],
  ]],
  ['Catalog', [
    ['Categories', '/admin/categories', 'categories'],
    ['Services', '/admin/admin-services', 'services'],
    ['Service requests', '/admin/vendor-service-requests', 'requests'],
  ]],
  ['Operations', [
    ['Bookings', '/admin/bookings', 'bookings'],
    ['Cancellations', '/admin/admin-cancellations', 'cancellations'],
    ['Refunds', '/admin/admin-refunds', 'refunds'],
  ]],
  ['Finance', [
    ['Payments', '/admin/payments', 'payments'],
    ['Wallet', '/admin/admin-wallet', 'wallet'],
  ]],
  ['Communication', [
    ['Reviews', '/admin/admin-reviews', 'reviews'],
    ['Messages', '/admin/messages', 'messages'],
  ]],
]

export default function AdminSidebar({ onNavigate }) {
  return (
    <nav id="admin-sidebar" className="dashboard-sidebar" aria-label="Admin navigation">
      {navigation.map(([title, links]) => (
        <div className="dashboard-nav-group" key={title}>
          {title && <p>{title}</p>}
          {links.map(([label, path, icon]) => (
            <NavLink key={path} to={path} onClick={onNavigate}>
              <AdminIcon name={icon} size={18} />
              {label}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  )
}
