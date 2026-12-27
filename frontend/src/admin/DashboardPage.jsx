import useAuth from '../useAuth'
import AnimatedValue from '../shared/AnimatedValue'
import adminStyles from './admin.module.css'
import recordsStyles from './shared/records.module.css'
import { Link, useLocation } from 'react-router-dom'
import { useAdminLocale } from './adminLocale'
import AdminIcon from './shared/AdminIcon'
import AdminIconAction from './shared/AdminIconAction'
import { adminDate, amount } from './shared/adminDisplay'
import DashboardActivity from './DashboardActivity'
import useAdminQuery from './useAdminQuery'
import AdminPerformance from './AdminPerformance'
import dashboardStyles from './dashboard.module.css'
import adminOverviewStyles from './admin-overview.module.css'

const activityDetails = {
  booking_completed: ['Booking completed', 'check'],
  booking_cancelled: ['Booking cancelled', 'cancellations'],
  deposit_paid: ['Deposit paid', 'payments'],
  balance_paid: ['Balance paid', 'payments'],
  refund_issued: ['Refund issued', 'refunds'],
}

function RecentActivity({ events }) {
  const { t } = useAdminLocale()
  return <section className={`${adminStyles['dashboard-panel']} ${adminOverviewStyles['admin-recent-activity']}`} data-dashboard-panel="" aria-labelledby="admin-recent-title">
    <h2 id="admin-recent-title">{t('Recent activity')}</h2>
    {!events.length ? <p>{t('No recent activity.')}</p> : <ul>
      {events.map(event => {
        const [title, icon] = activityDetails[event.type]
        const to = event.type === 'refund_issued' ? '/admin/admin-refunds?search=' + event.id + '&status=accepted' : '/admin/bookings/' + event.booking_id
        return <li key={event.type + '-' + event.id}>
          <Link to={to}>
            <span className={adminOverviewStyles['admin-overview-icon']}><AdminIcon name={icon} size={18} /></span>
            <span className={adminOverviewStyles['admin-event-description']}>
              <strong>{t(title)}</strong>
              <span><bdi>{event.service || t('Booking #{id}', { id: event.booking_id })}</bdi></span>
            </span>
            <span className={adminOverviewStyles['admin-event-meta']}>
              {event.amount != null && <strong><bdi>{amount(event.amount)}</bdi></strong>}
              <time dateTime={event.date}>{adminDate(event.date)}</time>
            </span>
            <AdminIcon name="next" size={15} />
          </Link>
        </li>
      })}
    </ul>}
  </section>
}

export default function DashboardPage({ onSessionExpired }) {
  const { t, language } = useAdminLocale()
  const { user } = useAuth()
  const ar = language === 'ar'
  const date = new Intl.DateTimeFormat(language + '-JO', { timeZone: 'Asia/Amman', dateStyle: 'full' }).format(new Date())
  const { hash } = useLocation()
  const { status, data, retry } = useAdminQuery('/api/admin/dashboard/overview', onSessionExpired)
  const number = new Intl.NumberFormat(language + '-JO')
  const queue = [
    ['Technician applications', 'applications', data?.stats.pendingVendors, '/admin/admin-applications?status=pending'],
    ['Service requests', 'services', data?.pendingServiceRequests, '/admin/vendor-service-requests?status=pending'],
    ['Refund requests', 'refunds', data?.stats.pendingRefunds, '/admin/admin-refunds?status=pending'],
  ]

  return <div className={`${dashboardStyles['admin-overview']} ${adminOverviewStyles['admin-command-overview']}`}>
    <header className={adminOverviewStyles['admin-overview-header']}>
      <div className={adminOverviewStyles.welcome}>
        <span aria-hidden="true">{user.photo_url ? <img src={user.photo_url} alt="" /> : <AdminIcon name="overview" size={25} />}</span>
        <div>
          <h1>{ar ? 'أهلًا، ' : 'Welcome, '}<bdi>{user.first_name || t('Admin')}</bdi></h1>
          <p>{date} · {t('Jordan time')}</p>
          {data && <nav aria-label={ar ? 'إجماليات المنصة' : 'Platform totals'}>
            <Link to="/admin/Users">{t('Total users')} <b>{number.format(data.stats.users)}</b></Link>
            <Link to="/admin/Users?role=vendor">{ar ? 'الفنيون' : 'Technicians'} <b>{number.format(data.stats.vendors)}</b></Link>
            <Link to="/admin/bookings">{t('Bookings')} <b>{number.format(data.stats.bookings)}</b></Link>
          </nav>}
        </div>
      </div>
      <AdminIconAction icon="bookings" label="View bookings" to="/admin/bookings" showLabel />
    </header>
    <section className={`${adminStyles['dashboard-panel']} ${adminOverviewStyles['admin-action-queue']}`} data-dashboard-panel="" aria-labelledby="admin-queue-title" aria-busy={status === 'loading'}>
      <h2 id="admin-queue-title">{t('Awaiting action')} {data && <bdi>{number.format(queue.reduce((sum, item) => sum + item[2], 0))}</bdi>}</h2>
      <ul>
        {queue.map(([title, icon, count, url]) => <li key={title}>
          <Link to={url} data-pending={count > 0}>
            <span className={adminOverviewStyles['admin-overview-icon']}><AdminIcon name={icon} size={18} /></span>
            <span>{t(title)}</span>
            <strong><bdi>{count == null ? '—' : <AnimatedValue value={count} format={number.format} />}</bdi></strong>
            <AdminIcon name="next" size={15} />
          </Link>
        </li>)}
      </ul>
      {(status === 'error' || status === 'forbidden') && <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
        <p role="alert">{t('The dashboard could not be loaded.')}</p>
        <AdminIconAction icon="retry" label="Try again" onClick={retry} />
      </div>}
    </section>
    <AdminPerformance onSessionExpired={onSessionExpired} activity={data && <RecentActivity events={data.recentActivity ?? []} />} />
    {data && <>
      <details open={hash === '#overview-activity'} className={adminOverviewStyles['admin-overview-details']}>
        <summary>{t('More dashboard activity')}</summary>
        <DashboardActivity data={data} onSessionExpired={onSessionExpired} />
      </details>
    </>}
  </div>
}
