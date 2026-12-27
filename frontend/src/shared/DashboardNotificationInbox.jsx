import EmptyIllustration from './EmptyIllustration'
import ConversationLink from './ConversationLink'
import bookingActionsStyles from './booking-actions.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import DashboardActivitySearch from './DashboardActivitySearch'
import AdminIcon from '../admin/shared/AdminIcon'
import AdminIconAction from '../admin/shared/AdminIconAction'
import RecordPagination from './RecordPagination'
import useSiteLanguage from './useSiteLanguage'
import vendorActivityStyles from '../vendor/vendor-activity.module.css'

const icons = { booking: 'bookings', service: 'services', refund: 'refunds', vendor_application: 'applications' }

export default function DashboardNotificationInbox({ inbox, status, retry, error, marking, onMarkRead, onPageChange, unread, filters, onSearch, selectedId, backToInbox }) {
  const { t, language } = useSiteLanguage()
  const dates = new Intl.DateTimeFormat(language + '-JO', {
    day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Amman',
  })

  return <div className={vendorActivityStyles['vendor-activity']}>
    <header className={vendorActivityStyles['vendor-activity-header']}>
      <div className={vendorActivityStyles['vendor-activity-title']}>
        <span className={vendorActivityStyles['vendor-activity-icon']}><AdminIcon name="bell" size={25} /></span>
        <div>
          <h1>{t('Notifications')}</h1>
          {unread != null && <p className={vendorActivityStyles['vendor-inbox-count']} role="status">
            {t('New notifications')} <bdi>{unread.toLocaleString(language + '-JO')}</bdi>
          </p>}
        </div>
      </div>
      {!selectedId && unread > 0 && <AdminIconAction icon="check" className={vendorActivityStyles['vendor-activity-action']}
        label="Mark notifications as read" showLabel onClick={onMarkRead} disabled={marking || !inbox} />}
    </header>
    {backToInbox}
    {!selectedId && <DashboardActivitySearch label="Search notifications" filters={filters} onSearch={onSearch} showReadStatus />}
    {error && <p className={`${vendorActivityStyles['vendor-activity-message']} ${recordsStyles['admin-record-error']}`} role="alert">{error}</p>}
    {status === 'error' && <div className={`${vendorActivityStyles['vendor-activity-message']} ${vendorActivityStyles['vendor-inbox-retry']}`}>
      <p role="alert">{t('Could not load notifications.')}</p>
      <AdminIconAction icon="retry" label="Try again" onClick={retry} />
    </div>}
    {!inbox && status === 'loading' && <p className={vendorActivityStyles['vendor-activity-message']} role="status">{t('Loading notifications.')}</p>}
    {inbox?.data.length === 0 && <p className={vendorActivityStyles['vendor-activity-message']}><EmptyIllustration type="bell" />{t(selectedId ? 'This notification is unavailable.' : Object.keys(filters).length ? 'No notifications match your search.' : 'You have no notifications yet.')}</p>}
    {inbox?.data.length > 0 && <ul className={vendorActivityStyles['vendor-activity-list']} aria-label={t('Notifications')}>
      {inbox.data.map(item => <li id={'notification-' + item.id} tabIndex={-1} className={`${vendorActivityStyles['vendor-inbox-entry']} ${bookingActionsStyles['notification-focus']}`} key={item.id} data-unread={!item.is_read}>
        <span className={vendorActivityStyles['vendor-activity-icon']}><AdminIcon name={icons[item.type] ?? 'bell'} /></span>
        <div className={vendorActivityStyles['vendor-inbox-copy']}>
          <div className={vendorActivityStyles['vendor-inbox-heading']}>
            <h2><bdi>{item.conversation_path ? <ConversationLink notice={item}>{item.title}</ConversationLink> : item.title}</bdi></h2>
            <span className={vendorActivityStyles['vendor-inbox-status']} data-unread={!item.is_read}>
              {t(item.is_read ? 'Read notification' : 'New notification')}
            </span>
          </div>
          {item.message && <p><bdi>{item.message}</bdi></p>}
          {item.action_path && <AdminIconAction icon="next" label="View request" to={item.action_path}
            className={vendorActivityStyles['vendor-inbox-link']} showLabel directional />}
          {item.created_at && <time className={vendorActivityStyles['vendor-inbox-meta']} dateTime={item.created_at}><bdi>{dates.format(new Date(item.created_at))}</bdi></time>}
        </div>
      </li>)}
    </ul>}
    {!selectedId && inbox?.last_page > 1 && <RecordPagination pagination={inbox} label="Notification pages" onPageChange={onPageChange} />}
  </div>
}
