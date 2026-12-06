import { useAdminLocale } from './adminLocale'
import AdminIconAction from './shared/AdminIconAction'
import DashboardActivity from './DashboardActivity'
import useAdminQuery from './useAdminQuery'
import ComparisonDashboard from '../shared/ComparisonDashboard'
import './dashboard.css'

export default function DashboardPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  const { status, data, retry } = useAdminQuery('/api/admin/dashboard/overview', onSessionExpired)
  const { stats, pendingServiceRequests } = data ?? {}
  const metrics = [
    ['Total users', stats?.users],
    ['Technicians', stats?.vendors],
    ['Total bookings', stats?.bookings],
  ]
  const operations = [
    ['Technician applications', stats?.pendingVendors, '/admin/admin-applications?status=pending'],
    ['Service requests', pendingServiceRequests, '/admin/vendor-service-requests?status=pending'],
    ['Refund requests', stats?.pendingRefunds, '/admin/admin-refunds?status=pending'],
  ]

  return (
    <div className="admin-overview">
      <header className="dashboard-heading">
        <div><h1>{t('Overview')}</h1><p>{t('Track bookings, payments, and requests awaiting review.')}</p></div>
        <AdminIconAction icon="bookings" label="View bookings" to="/admin/bookings" />
      </header>
      <ComparisonDashboard endpoint="/api/admin/dashboard/comparison" collectionsLabel="Payments collected"
        earningsLabel="Platform commission" walletUrl="/admin/admin-wallet"
        bookingsUrl="/admin/bookings" bookingDetailsUrl="/admin/bookings" metrics={metrics}
        operations={operations} onSessionExpired={onSessionExpired} />
      {status === 'error' && <div className="dashboard-message"><p role="alert">{t('The dashboard could not be loaded.')}</p>
        <AdminIconAction icon="retry" label="Try again" onClick={retry} /></div>}
      {data && <DashboardActivity data={data} onSessionExpired={onSessionExpired} />}
    </div>
  )
}
