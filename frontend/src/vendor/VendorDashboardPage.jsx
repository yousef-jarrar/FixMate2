import useSiteLanguage from '../shared/useSiteLanguage'
import AdminIconAction from '../admin/shared/AdminIconAction'
import useAuth from '../useAuth'
import ComparisonDashboard from '../shared/ComparisonDashboard'
import useVendorListing from './useVendorListing'

export default function VendorDashboardPage() {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const { items } = useVendorListing('/api/vendor/dashboard', 1, '', 0)
  const metrics = [
    ['Active offers', items?.active_offers],
    ['Upcoming bookings', items?.upcoming_bookings],
    ['Weekly time windows', items?.availability_windows],
  ]
  const operations = [
    ['Pending bookings', items?.pending_bookings, '/vendor/bookings'],
    ['My services', items?.active_offers, '/vendor/services'],
    ['Availability', items?.availability_windows, '/vendor/availability'],
  ]

  return (
    <div className="admin-overview">
      <header className="dashboard-heading">
        <div><h1>{t("Technician dashboard")}</h1><p>{t("Manage your bookings, services, and weekly hours.")}</p></div>
        <AdminIconAction icon="services" label="Manage services" to="/vendor/services" />
      </header>
      <ComparisonDashboard endpoint="/api/vendor/dashboard/comparison" collectionsLabel="Wallet credits"
        earningsLabel="Net earnings from services" walletUrl="/vendor/wallet"
        bookingsUrl="/vendor/bookings" metrics={metrics} operations={operations} onSessionExpired={expireSession} />
    </div>
  )
}
