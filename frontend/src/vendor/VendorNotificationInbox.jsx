import VendorActivitySearch from './VendorActivitySearch'
import AdminIcon from '../admin/shared/AdminIcon'
import AdminIconAction from '../admin/shared/AdminIconAction'
import RecordPagination from '../shared/RecordPagination'
import useSiteLanguage from '../shared/useSiteLanguage'
import './vendor-activity.css'

const icons = { booking: 'bookings', service: 'services', refund: 'refunds', vendor_application: 'applications' }

export default function VendorNotificationInbox({ inbox, status, retry, error, marking, onMarkRead, onPageChange, unread, filters, onSearch }) {
  const { t, language } = useSiteLanguage()
  const dates = new Intl.DateTimeFormat(language + '-JO', {
    day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Amman',
  })

  return <div className="vendor-activity">
    <header className="vendor-activity-header">
      <div className="vendor-activity-title">
        <span className="vendor-activity-icon"><AdminIcon name="bell" size={25} /></span>
        <div>
          <h1>{t('Notifications')}</h1>
          {unread != null && <p className="vendor-inbox-count" role="status">
            {t('New notifications')} <bdi>{unread.toLocaleString(language + '-JO')}</bdi>
          </p>}
        </div>
      </div>
      {unread > 0 && <AdminIconAction icon="check" className="vendor-activity-action"
        label="Mark notifications as read" showLabel onClick={onMarkRead} disabled={marking || !inbox} />}
    </header>
    <VendorActivitySearch label="Search notifications" filters={filters} onSearch={onSearch} showReadStatus />
    {error && <p className="vendor-activity-message admin-record-error" role="alert">{error}</p>}
    {status === 'error' && <div className="vendor-activity-message vendor-inbox-retry">
      <p role="alert">{t('Could not load notifications.')}</p>
      <AdminIconAction icon="retry" label="Try again" onClick={retry} />
    </div>}
    {!inbox && status === 'loading' && <p className="vendor-activity-message" role="status">{t('Loading notifications.')}</p>}
    {inbox?.data.length === 0 && <p className="vendor-activity-message">{t(Object.keys(filters).length ? 'No notifications match your search.' : 'You have no notifications yet.')}</p>}
    {inbox?.data.length > 0 && <ul className="vendor-activity-list" aria-label={t('Notifications')}>
      {inbox.data.map(item => <li className="vendor-inbox-entry" key={item.id} data-unread={!item.is_read}>
        <span className="vendor-activity-icon"><AdminIcon name={icons[item.type] ?? 'bell'} /></span>
        <div className="vendor-inbox-copy">
          <div className="vendor-inbox-heading">
            <h2><bdi>{item.title}</bdi></h2>
                        <span className="vendor-inbox-status" data-unread={!item.is_read}>
              {t(item.is_read ? 'Read notification' : 'New notification')}
            </span>
          </div>
          {item.message && <p><bdi>{item.message}</bdi></p>}
          {item.created_at && <time className="vendor-inbox-meta" dateTime={item.created_at}><bdi>{dates.format(new Date(item.created_at))}</bdi></time>}
        </div>
      </li>)}
    </ul>}
    {inbox?.last_page > 1 && <RecordPagination pagination={inbox} label="Notification pages" onPageChange={onPageChange} />}
  </div>
}
