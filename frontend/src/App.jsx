import { Navigate, Route, Routes } from 'react-router-dom'
import AccountPage from './AccountPage'
import AdminLayout from './admin/AdminLayout'
import ApplicationDetailsPage from './admin/applications/ApplicationDetailsPage'
import ApplicationsPage from './admin/applications/ApplicationsPage'
import BookingDetailsPage from './admin/bookings/BookingDetailsPage'
import BookingsPage from './admin/bookings/BookingsPage'
import CategoriesPage from './admin/catalog/CategoriesPage'
import ServiceRequestsPage from './admin/catalog/ServiceRequestsPage'
import ServicesPage from './admin/catalog/ServicesPage'
import DashboardPage from './admin/DashboardPage'
import MessageDetailsPage from './admin/feedback/MessageDetailsPage'
import MessagesPage from './admin/feedback/MessagesPage'
import ReviewsPage from './admin/feedback/ReviewsPage'
import CancellationsPage from './admin/finance/CancellationsPage'
import PaymentDetailsPage from './admin/finance/PaymentDetailsPage'
import PaymentsPage from './admin/finance/PaymentsPage'
import RefundsPage from './admin/finance/RefundsPage'
import WalletPage from './admin/finance/WalletPage'
import UserDetailsPage from './admin/users/UserDetailsPage'
import UsersPage from './admin/users/UsersPage'
import useAuth from './useAuth'

const adminPages = [
  ['dashboard', DashboardPage],
  ['bookings', BookingsPage],
  ['bookings/:bookingId', BookingDetailsPage],
  ['Users', UsersPage],
  ['Users/:recordId', UserDetailsPage],
  ['admin-applications', ApplicationsPage],
  ['admin-applications/:recordId', ApplicationDetailsPage],
  ['categories', CategoriesPage],
  ['admin-services', ServicesPage],
  ['vendor-service-requests', ServiceRequestsPage],
  ['payments', PaymentsPage],
  ['payments/:recordId', PaymentDetailsPage],
  ['admin-wallet', WalletPage],
  ['admin-cancellations', CancellationsPage],
  ['admin-refunds', RefundsPage],
  ['admin-reviews', ReviewsPage],
  ['messages', MessagesPage],
  ['messages/:recordId', MessageDetailsPage],
]

function App() {
  const { user, checking, expireSession } = useAuth()

  if (checking) return <AccountPage />

  const isAdmin = user?.role === 'admin'

  return (
    <Routes>
      <Route path="/" element={isAdmin ? <Navigate to="/admin/dashboard" replace /> : <AccountPage />} />
      <Route element={isAdmin ? <AdminLayout /> : <Navigate to="/" replace />}>
        {adminPages.map(([path, Page]) => (
          <Route key={path} path={`/admin/${path}`} element={<Page onSessionExpired={expireSession} />} />
        ))}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
