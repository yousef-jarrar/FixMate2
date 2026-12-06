import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import { api } from '../api'
import useSiteLanguage from './useSiteLanguage'

export default function NotificationLink({ to }) {
  const { pathname } = useLocation()
  const { t } = useSiteLanguage()
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    async function check() {
      try {
        const { data } = await api.get('/api/notifications', { signal: controller.signal })
        if (!controller.signal.aborted) setUnread(data.unread)
      } catch {
        // The notifications page displays request errors.
      }
    }
    check()
    const interval = window.setInterval(check, 15000)
    return () => { controller.abort(); window.clearInterval(interval) }
  }, [pathname])

  return <Link to={to} aria-label={t('Notifications') + (unread ? ' (' + unread + ')' : '')} className="admin-icon-button dashboard-notification-link">
    <AdminIcon name="messages" />
    {unread > 0 && <small aria-hidden="true">{unread > 99 ? '99+' : unread}</small>}
  </Link>
}
