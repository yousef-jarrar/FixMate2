import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import useAuth from '../useAuth'
import AdminSidebar from './AdminSidebar'
import AdminIcon from './shared/AdminIcon'
import brandIcon from './brand-icon.svg'
import './admin.css'
import './shared/records.css'

const themeKey = 'fixmate-admin-theme'

export default function AdminLayout() {
  const { user, busy: signingOut, error: signOutError, handleSignOut } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [dark, setDark] = useState(() => localStorage.getItem(themeKey) === 'dark')

  function toggleTheme() {
    setDark(!dark)
    localStorage.setItem(themeKey, dark ? 'light' : 'dark')
  }

  return (
    <div className="dashboard-layout" data-theme={dark ? 'dark' : 'light'}>
      <a className="dashboard-skip" href="#dashboard-content">Skip to main content</a>
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <Link className="admin-brand" to="/admin/dashboard">
            <img src={brandIcon} width={34} height={34} alt="" />
            FixMate
          </Link>
          <div className="admin-topbar-actions">
            <button className="admin-topbar-control" type="button" onClick={toggleTheme}
              aria-label="Dark mode" aria-pressed={dark} title="Dark mode">
              <AdminIcon name={dark ? 'sun' : 'moon'} />
            </button>
            <div className="admin-account">
              <span className="admin-avatar" aria-hidden="true">{user.first_name?.[0]}</span>
              <span className="admin-account-name" dir="auto">{user.first_name} {user.last_name}</span>
              <button className="admin-topbar-control" type="button" disabled={signingOut} onClick={handleSignOut}
                aria-label={signingOut ? 'Signing out' : 'Sign out'} title="Sign out">
                <AdminIcon name="logout" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="admin-shell">
        <button className="admin-sidebar-toggle" type="button" aria-controls="admin-sidebar"
          aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(!sidebarOpen)}>
          <AdminIcon name="menu" /> Admin sections
        </button>
        <AdminSidebar onNavigate={() => setSidebarOpen(false)} />

        <main id="dashboard-content" className="dashboard-main" tabIndex={-1}>
          {signOutError && <p className="dashboard-message" role="alert">{signOutError}</p>}
          <Outlet />
        </main>
      </div>
    </div>
  )
}
