import { useAdminLocale } from './adminLocale'
import AdminIconAction from './shared/AdminIconAction'
import { Link } from 'react-router-dom'
import { WeeklyBookings, BookingStatuses } from './BookingCharts'
import DashboardActivity from './DashboardActivity'
import AdminIcon from './shared/AdminIcon'
import useAdminQuery from './useAdminQuery'
import './dashboard.css'

const count = new Intl.NumberFormat('en-JO')
const revenue = new Intl.NumberFormat('en-JO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function DashboardSummary({ data, onSessionExpired }) {
  const { t } = useAdminLocale()
  const { stats, pendingServiceRequests, bookingChart, statusChart } = data
  const metrics = [
    [t('Total bookings'), stats.bookings, '/admin/bookings', 'bookings'],
    [t('Technicians'), stats.vendors, '/admin/Users?role=vendor', 'tool'],
    [t('Total users'), stats.users, '/admin/Users', 'users'],
  ]
  const queue = [
    [t('Technician applications'), stats.pendingVendors, '/admin/admin-applications', 'users'],
    [t('Service requests'), pendingServiceRequests, '/admin/vendor-service-requests', 'tool'],
    [t('Refund requests'), stats.pendingRefunds, '/admin/admin-refunds', 'payments'],
  ]

  return (
    <>
      <section className="admin-revenue" aria-labelledby="paid-revenue">
        <div className="admin-revenue-value">
          <span className="admin-tile-icon"><AdminIcon name="payments" /></span>
          <h2 id="paid-revenue">{t('Total payments collected')}</h2>
          <bdi className="admin-revenue-amount">{revenue.format(stats.paidAmount)} JOD</bdi>
        </div>
        <AdminIconAction icon="payments" label="View payments" to="/admin/payments" />
      </section>

      <section className="admin-overview-metrics" aria-label={t('Key metrics')}>
        {metrics.map(([label, value, path, icon]) => (
          <Link className="admin-metric-card" key={label} to={path}>
            <span className="admin-tile-icon"><AdminIcon name={icon} /></span>
            <span className="admin-metric-content">
              <span>{label}</span>
              <strong><bdi>{count.format(value)}</bdi></strong>
            </span>
            <AdminIcon name="next" />
          </Link>
        ))}
      </section>

      <div className="admin-overview-grid">
        <WeeklyBookings chart={bookingChart} />
        <section className="dashboard-panel admin-review-queue" aria-labelledby="review-queue">
          <div className="admin-chart-heading"><h2 id="review-queue">{t('Pending review')}</h2></div>
          <ul>
            {queue.map(([label, total, path, icon]) => (
              <li key={label}>
                <Link to={`${path}?status=pending`}>
                  <span className="admin-tile-icon"><AdminIcon name={icon} /></span>
                  <span>{label}</span>
                  <strong><bdi>{count.format(total)}</bdi></strong>
                  <AdminIcon name="next" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <BookingStatuses chart={statusChart} />
      <DashboardActivity data={data} onSessionExpired={onSessionExpired} />
    </>
  )
}

export default function DashboardPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  const { status, data, retry } = useAdminQuery('/api/admin/dashboard/overview', onSessionExpired)

  return (
    <div className="admin-overview">
      <header className="dashboard-heading">
        <div>
          <h1>{t('Overview')}</h1>
          <p>{t('Track bookings, payments, and requests awaiting review.')}</p>
        </div>
        <AdminIconAction icon="bookings" label="View bookings" to="/admin/bookings" />
      </header>

      {status === 'loading' && <p className="dashboard-message" role="status">{t('Loading dashboard.')}</p>}
      {status === 'forbidden' && <p className="dashboard-message" role="alert">{t('Administrator access is required.')}</p>}
      {status === 'error' && (
        <div className="dashboard-message">
          <p role="alert">{t('The dashboard could not be loaded.')}</p>
          <AdminIconAction icon="retry" label="Try again" onClick={retry} />
        </div>
      )}
      {status === 'ready' && <DashboardSummary data={data} onSessionExpired={onSessionExpired} />}
    </div>
  )
}
