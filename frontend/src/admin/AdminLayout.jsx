import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import useAuth from '../useAuth'
import { AdminLocale, getAdminLanguage, saveAdminLanguage, useAdminLocale } from './adminLocale'
import AdminSidebar from './AdminSidebar'
import AdminIconAction from './shared/AdminIconAction'
import brandIcon from './brand-icon.svg'
import './admin.css'
import './shared/records.css'

const themeKey = 'fixmate-admin-theme'

export default function AdminLayout() {
  const [language, setLanguage] = useState(getAdminLanguage)

  function toggleLanguage() {
    const next = language === 'en' ? 'ar' : 'en'
    saveAdminLanguage(next)
    setLanguage(next)
  }

  return (
    <AdminLocale value={language}>
      <AdminShell onToggleLanguage={toggleLanguage} />
    </AdminLocale>
  )
}

function AdminShell({ onToggleLanguage }) {
  const { user, busy: signingOut, error: signOutError, handleSignOut } = useAuth()
  const { language, t } = useAdminLocale()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [dark, setDark] = useState(() => localStorage.getItem(themeKey) === 'dark')

  function toggleTheme() {
    setDark(!dark)
    localStorage.setItem(themeKey, dark ? 'light' : 'dark')
  }

  return (
    <div className="dashboard-layout" lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'} data-theme={dark ? 'dark' : 'light'}>
      <a className="dashboard-skip" href="#dashboard-content">{t('Skip to main content')}</a>
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <Link className="admin-brand" to="/admin/dashboard">
            <img src={brandIcon} width={34} height={34} alt="" />
            FixMate
          </Link>
          <div className="admin-topbar-actions">
            <AdminIconAction icon="language" label={language === 'en' ? 'العربية' : 'English'}
              lang={language === 'en' ? 'ar' : 'en'} onClick={onToggleLanguage} />
            <AdminIconAction icon={dark ? 'sun' : 'moon'} label="Dark mode" aria-pressed={dark} onClick={toggleTheme} />
            <div className="admin-account">
              <span className="admin-avatar" aria-hidden="true">{user.first_name?.[0]}</span>
              <span className="admin-account-name" dir="auto">{user.first_name} {user.last_name}</span>
              <AdminIconAction icon="logout" label={signingOut ? 'Signing out' : 'Sign out'} directional
                disabled={signingOut} onClick={handleSignOut} />
            </div>
          </div>
        </div>
      </header>

      <div className="admin-shell">
        <div className="admin-sidebar-toggle">
          <AdminIconAction icon="menu" label="Admin sections" aria-controls="admin-sidebar"
            aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(!sidebarOpen)} />
        </div>
        <AdminSidebar onNavigate={() => setSidebarOpen(false)} />

        <main id="dashboard-content" className="dashboard-main" tabIndex={-1}>
          {signOutError && <p className="dashboard-message" role="alert">{signOutError}</p>}
          <Outlet />
        </main>
      </div>
    </div>
  )
}
