import AdminIcon from '../admin/shared/AdminIcon'
import ConversationLink from './ConversationLink'
import adminStyles from '../admin/admin.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import bookingNoticeStyles from './booking-notice.module.css'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'
import useSiteLanguage from '../shared/useSiteLanguage'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useNotificationList } from './useAccountQuery'
import AdminTable from '../admin/shared/AdminTable'
import AdminIconAction from '../admin/shared/AdminIconAction'
import useAuth from '../useAuth'
import RecordPagination from './RecordPagination'
import { accountKey, useReadNotificationsMutation } from '../store/accountApi'
import CustomerBookingActions from '../customer/CustomerBookingActions'
import DashboardNotificationInbox from './DashboardNotificationInbox'
import bookingActionsStyles from './booking-actions.module.css'

const columns = (t, language, retry) => [
  ['Notification', item => <strong id={'notification-' + item.id} className={bookingActionsStyles['notification-focus']} tabIndex={-1} dir="auto">{item.conversation_path ? <ConversationLink notice={item}>{item.title}</ConversationLink> : item.title}</strong>],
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
  const notification = params.get('notification')
  const selectedId = notification && /^[1-9]\d*$/.test(notification) ? notification : null
  const requestParams = selectedId ? { notification: selectedId } : hasFilters || page !== '1' ? { ...activeFilters, page } : undefined
  const query = useNotificationList(requestParams, 15000)
  const latestQuery = useNotificationList()
  const [error, setError] = useState('')
  const [readNotifications, { isLoading: marking }] = useReadNotificationsMutation()
  const { retry } = query

  const inbox = query.data
  const unread = latestQuery.data?.unread ?? inbox?.unread
  const selected = inbox?.data.find(item => String(item.id) === selectedId)
  const account = accountKey(user)
  const focusId = selected?.id

  useEffect(() => {
    if (focusId == null) return
    document.getElementById('notification-' + focusId)?.focus()
  }, [focusId])

  useEffect(() => {
    if (!selected || selected.is_read || !account) return
    readNotifications({ account, admin, notification: selected.id }).unwrap().catch(failure => {
      if ([401, 419].includes(failure.status)) expireSession()
    })
  }, [account, admin, expireSession, readNotifications, selected])

  function updateSearch(filters) {
    setParams(filters)
  }

  async function markRead() {
    if (!inbox || marking) return
    setError('')
    try {
      const latest = hasFilters || inbox.current_page !== 1 ? await latestQuery.retry().unwrap() : inbox
      if (!latest.latest_id) return
      await readNotifications({ account, through: latest.latest_id, admin }).unwrap()
    } catch (failure) {
      if ([401, 419].includes(failure.status)) expireSession()
      else setError(t('Could not mark notifications as read.'))
    }
  }

  function changePage(page) {
    setParams({ ...activeFilters, page })
  }

  const backToInbox = selectedId && <Link className={siteStyles['site-text-link']} to={{ search: '', hash: '' }}>{t('View all notifications')}</Link>
  if (dashboard) return <DashboardNotificationInbox inbox={inbox} status={query.status} retry={retry} selectedId={selectedId} backToInbox={backToInbox}
    error={error} marking={marking} onMarkRead={markRead} onPageChange={changePage} unread={unread} filters={activeFilters} onSearch={updateSearch} />

  return <>
    <header className={adminStyles['dashboard-heading']} data-dashboard-heading="" data-vendor-banner={user?.role === 'vendor' ? '' : undefined}><h1>{user?.role === 'vendor' && <AdminIcon name="bell" size={22} />}{t('Notifications')}</h1></header>
    <section className={`${adminStyles['dashboard-panel']} ${bookingActionsStyles['booking-actions-table']} ${bookingNoticeStyles['booking-actions-table']}`} data-dashboard-panel="">
      {backToInbox}
      {!inbox && query.status === 'loading' && <p role="status">{t('Loading notifications.')}</p>}
      {query.status === 'error' && <div className={recordsStyles['admin-record-actions']} data-admin-record-actions=""><p role="alert">{t('Could not load notifications.')}</p><AdminIconAction icon="retry" label="Try again" onClick={retry} /></div>}
      {inbox && <>
        {!selectedId && unread > 0 && <AdminIconAction icon="check" label="Mark notifications as read" disabled={marking} onClick={markRead} />}
        {error && <p role="alert">{error}</p>}
        <AdminTable label={t('Notifications')} columns={columns(t, language, retry)} rows={inbox.data} emptyMessage={t(selectedId ? 'This notification is unavailable.' : 'You have no notifications yet.')} />
        {!selectedId && <RecordPagination pagination={inbox} label="Notification pages" onPageChange={changePage} />}
      </>}
    </section>
  </>
}
