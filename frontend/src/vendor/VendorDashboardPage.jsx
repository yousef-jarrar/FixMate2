import { Link } from 'react-router-dom'
import useSiteLanguage from '../shared/useSiteLanguage'
import AdminIcon from '../admin/shared/AdminIcon'
import AdminIconAction from '../admin/shared/AdminIconAction'
import { label } from '../admin/shared/adminDisplay'
import useAdminQuery from '../admin/useAdminQuery'
import useAuth from '../useAuth'
import ComparisonDashboard from '../shared/ComparisonDashboard'
import { formatBookingAppointment } from '../shared/bookingAppointment'
import './vendor-overview.css'

function NextVisit({ query }) {
  const { t, language } = useSiteLanguage()
  const visit = query.data?.data.next_visit
  const appointment = visit && formatBookingAppointment(visit, language)
  const unavailable = ['error', 'forbidden'].includes(query.status)

  return <section className="vendor-next-visit" aria-labelledby="vendor-next-visit-title" aria-busy={query.status === 'loading'}>
    <div className="vendor-next-visit-icon" aria-hidden="true"><AdminIcon name="bookings" size={24} /></div>
    <div className="vendor-next-visit-copy">
      <h2 id="vendor-next-visit-title">{t('Next visit')}</h2>
      {query.status === 'loading' && <p role="status">{t('Loading bookings.')}</p>}
      {unavailable && <p role="alert">{t('Could not load bookings.')}</p>}
      {query.status === 'ready' && (visit ? <>
        <p className="vendor-next-visit-service"><bdi>{visit.service_name}</bdi></p>
        <div className="vendor-next-visit-facts">
          <span><AdminIcon name="bookings" size={17} /><bdi>{appointment.date}</bdi></span>
          <span><bdi>{appointment.time}</bdi> {t('Jordan time')}</span>
          {visit.visit_area && <span><AdminIcon name="pin" size={17} /><bdi>{visit.visit_area}</bdi></span>}
        </div>
      </> : <p>{t('No upcoming visits.')}</p>)}
    </div>
    {unavailable && <AdminIconAction icon="retry" label="Try again" showLabel onClick={query.retry} />}
    {query.status === 'ready' && <div className="vendor-next-visit-actions">
      {visit && <span className="admin-status" data-status={visit.status}>{t(label(visit.status))}</span>}
      <Link className="vendor-next-visit-link" to={visit ? '/vendor/bookings?q=' + visit.id : '/vendor/availability'}>
        {t(visit ? 'View booking' : 'Set working hours')} <AdminIcon name="next" size={17} />
      </Link>
    </div>}
  </section>
}

export default function VendorDashboardPage() {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const summary = useAdminQuery('/api/vendor/dashboard', expireSession)
  const items = summary.data?.data
  const metrics = [
    ['Upcoming bookings', items?.upcoming_bookings],
    ['Active offers', items?.active_offers],
    ['Open quick repair requests', items?.open_quick_requests],
  ]
  const operations = [
    ['Pending bookings', items?.pending_bookings, '/vendor/bookings?status=pending'],
    ['Open quick repair requests', items?.open_quick_requests, '/vendor/dispatch'],
    ['My services', items?.active_offers, '/vendor/services'],
    ['Availability', items?.availability_windows, '/vendor/availability'],
  ]

  return (
    <div className="admin-overview vendor-overview">
      <header className="dashboard-heading">
        <h1>{t('Technician dashboard')}</h1>
      </header>
      <NextVisit query={summary} />
      <ComparisonDashboard endpoint="/api/vendor/dashboard/comparison" collectionsLabel="Wallet credits"
        earningsLabel="Net earnings from services" walletUrl="/vendor/wallet"
        bookingsUrl="/vendor/bookings" metrics={metrics} operations={operations}
        onSessionExpired={expireSession} compact />
    </div>
  )
}
