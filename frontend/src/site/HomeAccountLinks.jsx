import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import { favoritesUrl } from '../api/favorites'
import { notificationsUrl } from '../api/notifications'
import useAdminQuery from '../admin/useAdminQuery'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import adminStyles from '../admin/admin.module.css'
import siteStyles from './site.module.css'

export default function HomeAccountLinks({ destination }) {
  const { user, handleSignOut, busy, expireSession } = useAuth()
  const { t } = useSiteLanguage()
  const menus = useRef(null)
  const customer = user.role === 'customer'
  const inboxPath = { admin: '/admin/notifications', vendor: '/vendor/notifications', customer: '/profile/notifications' }[user.role]
  const notifications = useAdminQuery(notificationsUrl(user.role === 'admin'), expireSession)
  const favorites = useAdminQuery(customer ? favoritesUrl : null, expireSession)
  const inbox = notifications.data ?? notifications.latestData
  const { retry } = notifications
  const unread = inbox?.unread ?? 0
  const saved = favorites.data?.meta.total ?? 0

  useEffect(() => {
    function closeOutside(event) {
      for (const menu of menus.current?.querySelectorAll('details[open]') ?? []) {
        if (!menu.contains(event.target)) menu.open = false
      }
    }

    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [])

  useEffect(() => {
    if (user.role !== 'admin') return

    const interval = window.setInterval(retry, 20000)
    window.addEventListener('focus', retry)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', retry)
    }
  }, [retry, user.role])

  function closeMenu(event) {
    if (event.key !== 'Escape') return
    const menu = event.target.closest('details[open]')
    if (!menu) return
    menu.open = false
    menu.querySelector('summary')?.focus()
  }

  function closeOnNavigate(event) {
    const menu = event.target.closest('a')?.closest('details')
    if (menu) menu.open = false
  }

  return <div className={`${adminStyles['site-home-account-links']} ${siteStyles['site-home-account-links']}`} ref={menus} onKeyDown={closeMenu} onClick={closeOnNavigate}>
    <details className={`${adminStyles['site-account-menu']} ${siteStyles['site-account-menu']} ${siteStyles['site-home-notifications']}`} onToggle={event => {
      if (event.currentTarget.open && notifications.status !== 'loading') notifications.retry()
    }}>
      <summary className={`${adminStyles['site-home-icon']} ${siteStyles['site-home-icon']}`} aria-label={t('Notifications')}><AdminIcon name="bell" />
        {unread > 0 && <span className={`${adminStyles['site-home-counter']} ${siteStyles['site-home-counter']}`}>{unread > 99 ? '99+' : unread}</span>}
      </summary>
      <div className={`${adminStyles['site-account-popover']} ${siteStyles['site-account-popover']}`}>
        <strong>{t('Notifications')}</strong>
        {!inbox && notifications.status === 'loading' && <p role="status">{t('Loading notifications.')}</p>}
        {notifications.status === 'error' && <p role="alert">{t('Could not load notifications.')}</p>}
        {inbox?.data.slice(0, 5).map(notice => {
          const content = <><strong dir="auto">{notice.title}</strong><p dir="auto">{notice.message}</p></>
          const props = { className: `${adminStyles['site-home-notice']} ${siteStyles['site-home-notice']}`, 'data-unread': !notice.is_read }
          return notice.action_path
            ? <Link key={notice.id} {...props} to={notice.action_path}>{content}</Link>
            : <div key={notice.id} {...props}>{content}</div>
        })}
        {inbox?.data.length === 0 && <p>{t('No notifications yet.')}</p>}
        {inboxPath && <Link to={inboxPath}>{t('View all notifications')}</Link>}
      </div>
    </details>
    {customer && <Link className={`${adminStyles['site-home-icon']} ${siteStyles['site-home-icon']} ${siteStyles['site-home-favorites']}`} to="/profile/favorites" aria-label={t('Favorites')}>
      <AdminIcon name="heart" />{saved > 0 && <span className={`${adminStyles['site-home-counter']} ${siteStyles['site-home-counter']}`}>{saved > 99 ? '99+' : saved}</span>}
    </Link>}
    <details className={`${adminStyles['site-account-menu']} ${siteStyles['site-account-menu']}`}>
      <summary className={`${adminStyles['site-home-icon']} ${siteStyles['site-home-icon']} ${adminStyles['site-home-avatar']} ${siteStyles['site-home-avatar']}`} aria-label={t('Account menu')}>
        {user.profile_photo_url ? <img src={user.profile_photo_url} alt="" /> : Array.from(user.first_name ?? '')[0]}
      </summary>
      <div className={`${adminStyles['site-account-popover']} ${siteStyles['site-account-popover']}`}>
        <Link to={destination}>{t(customer ? 'My profile' : 'My workspace')}</Link>
        <button type="button" onClick={handleSignOut} disabled={busy}>{t('Sign out')}</button>
      </div>
    </details>
  </div>
}
