import AdminIcon from '../admin/shared/AdminIcon'
import AdminIconAction from '../admin/shared/AdminIconAction'
import { adminDate } from '../admin/shared/adminDisplay'
import RecordPagination from '../shared/RecordPagination'
import useSiteLanguage from '../shared/useSiteLanguage'
import './vendor-activity.css'

const icons = { booking: 'bookings', service: 'services', refund: 'refunds', vendor_application: 'applications' }

export default function VendorNotificationInbox({ inbox, status, retry, error, marking, onMarkRead, onPageChange }) {
  const { t, language } = useSiteLanguage()
  const unread = inbox?.unread

  return <div className="vendor-activity">
    <header className="vendor-activity-header">
      <div className="vendor-activity-title">
        <span className="vendor-activity-icon"><AdminIcon name="bell" size={25} /></span>
        <div>
          <h1>{t('Notifications')}</h1>
          {unread != null && <p className="vendor-inbox-count" role="status">
            <bdi>{unread.toLocaleString(language === 'ar' ? 'ar-JO' : 'en-JO')}</bdi> {t('Unread')}
          </p>}
        </div>
      </div>
      {unread > 0 && <AdminIconAction icon="check" className="vendor-activity-action"
        label="Mark notifications as read" showLabel onClick={onMarkRead} disabled={marking} />}
    </header>
    {error && <p className="vendor-activity-message admin-record-error" role="alert">{error}</p>}
    {status === 'error' && <div className="vendor-activity-message vendor-inbox-retry">
      <p role="alert">{t('Could not load notifications.')}</p>
      <AdminIconAction icon="retry" label="Try again" onClick={retry} />
    </div>}
    {!inbox && status === 'loading' && <p className="vendor-activity-message" role="status">{t('Loading notifications.')}</p>}
    {inbox?.data.length === 0 && <p className="vendor-activity-message">{t('You have no notifications yet.')}</p>}
    {inbox?.data.length > 0 && <ul className="vendor-activity-list" aria-label={t('Notifications')}>
      {inbox.data.map(item => <li className="vendor-inbox-entry" key={item.id} data-unread={!item.is_read}>
        <span className="vendor-activity-icon"><AdminIcon name={icons[item.type] ?? 'bell'} /></span>
        <div className="vendor-inbox-copy">
          <h2 dir="auto">{item.title}</h2>
          {item.message && <p dir="auto">{item.message}</p>}
        </div>
        <div className="vendor-inbox-meta">
          {!item.is_read && <span className="vendor-inbox-unread">{t('Unread')}</span>}
          {item.created_at && <time dateTime={item.created_at}>{adminDate(item.created_at)}</time>}
        </div>
      </li>)}
    </ul>}
    {inbox?.last_page > 1 && <RecordPagination pagination={inbox} label="Notification pages" onPageChange={onPageChange} />}
  </div>
}
