import adminStyles from '../admin/admin.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import bookingNoticeStyles from './booking-notice.module.css'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'
import useSiteLanguage from '../shared/useSiteLanguage'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import useAdminQuery from '../admin/useAdminQuery'
import AdminTable from '../admin/shared/AdminTable'
import AdminIconAction from '../admin/shared/AdminIconAction'
import useAuth from '../useAuth'
import RecordPagination from './RecordPagination'
import { getNotifications, markNotificationsRead, notificationsUrl } from '../api/notifications'
import CustomerBookingActions from '../customer/CustomerBookingActions'
import DashboardNotificationInbox from './DashboardNotificationInbox'
import bookingActionsStyles from './booking-actions.module.css'

const columns = (t, language, retry) => [
  ['Notification', item => <strong dir="auto">{item.title}</strong>],
  ['Details', item => <>
    <span dir="auto">{item.message}</span>
    {(item.booking_approved || item.booking_replacement_available) && <div className={bookingActionsStyles['notification-booking']}>
      {item.booking && <CustomerBookingActions booking={item.booking} onChanged={retry} fromNotification />}
      <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to={item.booking ? '/profile/bookings?booking=' + item.booking.id : '/profile/bookings'}>
        {t(item.booking ? 'View booking' : 'My bookings')}
      </Link>
    </div>}
  </>],
  ['Received', item => item.created_at && new Date(item.created_at).toLocaleString(language === 'ar' ? 'ar-JO' : 'en-JO', { timeZone: 'Asia/Amman' })],
].map(([heading, cell]) => [t(heading), cell])

export default function NotificationsPage({ dashboard = false }) {
  const { t, language } = useSiteLanguage()
  const [params, setParams] = useSearchParams()
  const { user, expireSession } = useAuth()
  const admin = user?.role === 'admin'
  const activeFilters = dashboard ? Object.fromEntries(
    ['search', 'from', 'to', 'status'].map(key => [key, (params.get(key) ?? '').trim()]).filter(([, value]) => value),
  ) : {}
  const hasFilters = Object.keys(activeFilters).length > 0
  const page = params.get('page') ?? '1'
  const requestParams = new URLSearchParams({ ...activeFilters, page })
  const query = useAdminQuery(notificationsUrl(admin) + '?' + requestParams, expireSession)
  const [error, setError] = useState('')
  const [marking, setMarking] = useState(false)
  const { retry } = query

  useEffect(() => {
    const interval = window.setInterval(retry, 15000)
    window.addEventListener('focus', retry)
    return () => { window.clearInterval(interval); window.removeEventListener('focus', retry) }
  }, [retry])

  const previous = query.latestData
  const sameSearchPage = previous?.current_page === Number(page) &&
    ['search', 'from', 'to', 'status'].every(key => previous[key] === (activeFilters[key] ?? ''))
  const inbox = query.data ?? (!dashboard || sameSearchPage ? previous : null)
  const unread = (query.data ?? query.latestData)?.unread

  function updateSearch(filters) {
    setParams(filters)
  }

  async function markRead() {
    if (!inbox || marking) return
    setError('')
    setMarking(true)
    try {
      const latest = hasFilters || inbox.current_page !== 1
        ? await getNotifications(admin)
        : inbox
      if (latest.data.length === 0) return
      await markNotificationsRead(latest.data[0].id, admin)
      retry()
    } catch (failure) {
      if ([401, 419].includes(failure.response?.status)) expireSession()
      else setError(t('Could not mark notifications as read.'))
    } finally {
      setMarking(false)
    }
  }

  function changePage(page) {
    setParams({ ...activeFilters, page })
  }

  if (dashboard) return <DashboardNotificationInbox inbox={inbox} status={query.status} retry={retry}
    error={error} marking={marking} onMarkRead={markRead} onPageChange={changePage} unread={unread} filters={activeFilters} onSearch={updateSearch} />

  return <>
    <header className={adminStyles['dashboard-heading']} data-dashboard-heading=""><h1>{t('Notifications')}</h1></header>
    <section className={`${adminStyles['dashboard-panel']} ${bookingActionsStyles['booking-actions-table']} ${bookingNoticeStyles['booking-actions-table']}`} data-dashboard-panel="">
      {!inbox && query.status === 'loading' && <p role="status">{t('Loading notifications.')}</p>}
      {query.status === 'error' && <div className={recordsStyles['admin-record-actions']} data-admin-record-actions=""><p role="alert">{t('Could not load notifications.')}</p><AdminIconAction icon="retry" label="Try again" onClick={retry} /></div>}
      {inbox && <>
        {inbox.unread > 0 && <AdminIconAction icon="check" label="Mark notifications as read" disabled={marking} onClick={markRead} />}
        {error && <p role="alert">{error}</p>}
        <AdminTable label={t('Notifications')} columns={columns(t, language, retry)} rows={inbox.data} emptyMessage={t('You have no notifications yet.')} />
        <RecordPagination pagination={inbox} label="Notification pages" onPageChange={changePage} />
      </>}
    </section>
  </>
}
