import NotFound from './site/NotFound'
import { lazy } from 'react'
import { matchPath, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import useAuth from './useAuth'
import SiteLayout from './site/SiteLayout'
import RouteLoading from './shared/RouteLoading'

// Pages loaded on demand
const AccountPage = lazy(() => import('./AccountPage'))
const AdminLayout = lazy(() => import('./admin/AdminLayout'))
const ApplicationDetailsPage = lazy(() => import('./admin/applications/ApplicationDetailsPage'))
const ApplicationsPage = lazy(() => import('./admin/applications/ApplicationsPage'))
const BookingDetailsPage = lazy(() => import('./admin/bookings/BookingDetailsPage'))
const BookingsPage = lazy(() => import('./admin/bookings/BookingsPage'))
const CategoriesPage = lazy(() => import('./admin/catalog/CategoriesPage'))
const ServiceRequestsPage = lazy(() => import('./admin/catalog/ServiceRequestsPage'))
const ServicesPage = lazy(() => import('./admin/catalog/ServicesPage'))
const SupportMessagesPage = lazy(() => import('./shared/SupportMessagesPage'))
const MessageDetailsPage = lazy(() => import('./admin/feedback/MessageDetailsPage'))
const MessagesPage = lazy(() => import('./admin/feedback/MessagesPage'))
const ReviewsPage = lazy(() => import('./admin/feedback/ReviewsPage'))
const CancellationsPage = lazy(() => import('./admin/finance/CancellationsPage'))
const PaymentDetailsPage = lazy(() => import('./admin/finance/PaymentDetailsPage'))
const PaymentsPage = lazy(() => import('./admin/finance/PaymentsPage'))
const RefundsPage = lazy(() => import('./admin/finance/RefundsPage'))
const FinancialSettings = lazy(() => import('./admin/finance/FinancialSettings'))
const WalletPage = lazy(() => import('./admin/finance/WalletPage'))
const UserDetailsPage = lazy(() => import('./admin/users/UserDetailsPage'))
const UsersPage = lazy(() => import('./admin/users/UsersPage'))
const TechnicianApplicationPage = lazy(() => import('./account/TechnicianApplicationPage'))
const RegisterPage = lazy(() => import('./account/RegisterPage'))
const CustomerProfileLayout = lazy(() => import('./customer/CustomerProfileLayout'))
const CustomerOfferPage = lazy(() => import('./customer/CustomerOfferPage'))
const CustomerBookingsPage = lazy(() => import('./customer/CustomerBookingsPage'))
const ReplacementBookingPage = lazy(() => import('./customer/ReplacementBookingPage'))
const CustomerFavoritesPage = lazy(() => import('./customer/CustomerFavoritesPage'))
const NotificationsPage = lazy(() => import('./shared/NotificationsPage'))
const VendorServicesPage = lazy(() => import('./vendor/VendorServicesPage'))
const VendorLayout = lazy(() => import('./vendor/VendorLayout'))
const VendorMessagesPage = lazy(() => import('./vendor/VendorMessagesPage'))
const VendorBookingsPage = lazy(() => import('./vendor/VendorBookingsPage'))
const VendorAvailabilityPage = lazy(() => import('./vendor/VendorAvailabilityPage'))
const VendorAccountPage = lazy(() => import('./vendor/VendorAccountPage'))
const VendorPersonalDetailsPage = lazy(() => import('./vendor/VendorPersonalDetailsPage'))
const VendorWalletPage = lazy(() => import('./vendor/VendorWalletPage'))
const VendorCoveragePage = lazy(() => import('./vendor/VendorCoveragePage'))
const VendorDispatchPage = lazy(() => import('./vendor/VendorDispatchPage'))
const VendorPortfolioPage = lazy(() => import('./vendor/VendorPortfolioPage'))
const HomePage = lazy(() => import('./site/HomePage'))
const HomeDiagnosis = lazy(() => import('./site/HomeDiagnosis'))
const SiteServicesPage = lazy(() => import('./site/SiteServicesPage'))
const SiteCategoriesPage = lazy(() => import('./site/SiteCategoriesPage'))
const SiteOfferPage = lazy(() => import('./site/SiteOfferPage'))
const AboutPage = lazy(() => import('./site/AboutPage'))
const HowItWorksPage = lazy(() => import('./site/HowItWorksPage'))
const FaqPage = lazy(() => import('./site/FaqPage'))
const ContactPage = lazy(() => import('./site/ContactPage'))
const SiteToolPage = lazy(() => import('./site/SiteToolPage'))

const QuickRepairPage = lazy(() => import('./customer/QuickRepairPage'))
const CustomerAccountPage = lazy(() => import('./customer/CustomerAccountPage'))
const CustomerDepositPage = lazy(() => import('./customer/CustomerDepositPage'))
const CustomerInvoicePage = lazy(() => import('./customer/CustomerInvoicePage'))
const TechnicianPage = lazy(() => import('./site/TechnicianPage'))
const SiteTechniciansPage = lazy(() => import('./site/SiteTechniciansPage'))
const JoinTechnicianPage = lazy(() => import('./site/JoinTechnicianPage'))
const DashboardPage = lazy(() => import('./admin/DashboardPage'))
const VendorDashboardPage = lazy(() => import('./vendor/VendorDashboardPage'))

// Redirects for existing customer links
const customerRouteRedirects = [
  ['/customer', '/profile'],
  ['/customer/account', '/profile'],
  ['/customer/bookings', '/profile/bookings'],
  ['/customer/favorites', '/profile/favorites'],
  ['/customer/notifications', '/profile/notifications'],
  ['/customer/services', '/services'],
  ['/customer/diagnosis', '/diagnosis'],
  ['/customer/nearby', '/nearby'],
]

function OfferBookingRedirect() {
  const { offerId } = useParams()
  return <Navigate to={'/services/' + encodeURIComponent(offerId) + '/book'} replace />
}

// Admin page paths and components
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
  ['financial-settings', FinancialSettings],
  ['admin-cancellations', CancellationsPage],
  ['admin-refunds', RefundsPage],
  ['admin-reviews', ReviewsPage],
  ['messages', MessagesPage],
  ['messages/:recordId', MessageDetailsPage],
]

function adminReturnPath(destination) {
  if (typeof destination?.pathname === 'string' && (
    destination.pathname === '/admin/notifications' ||
    adminPages.some(([path]) => matchPath('/admin/' + path, destination.pathname))
  )) {
    return { pathname: destination.pathname, search: destination.search, hash: destination.hash }
  }

  return '/admin/dashboard'
}

// Allowed destinations after sign-in
const allowedReturnPaths = new Set([
  '/profile',
  '/profile/bookings',
  '/profile/favorites',
  '/profile/notifications',
  '/diagnosis',
  '/nearby',
  '/contact',
  '/technician-application',
])

function canResumePath(path) {
  return typeof path === 'string' && (
    allowedReturnPaths.has(path) ||
    /^\/services\/\d+(?:\/book)?$/.test(path) ||
    /^\/profile\/bookings\/\d+\/(?:pay|invoice)$/.test(path)
  )
}

function AppRoutes() {
  const { user, checking, expireSession } = useAuth()
  const { pathname, search, hash, state } = useLocation()

  // Account roles
  const role = user?.role
  const isAdmin = role === 'admin'
  const isVendor = role === 'vendor'
  const isCustomer = role === 'customer'

  // Return after sign-in
  const returnTo = state?.returnTo
  const canResume = canResumePath(returnTo)
  const signIn = <Navigate to="/login" state={{ returnTo: pathname }} replace />
  const adminSignIn = <Navigate to="/admin/login" state={{ returnTo: { pathname, search, hash } }} replace />

  return (
    <Routes>
      <Route element={<SiteLayout />}>
        {/* Public website routes */}
        <Route index element={<HomePage />} />
        <Route path="/services" element={<SiteServicesPage />} />
        <Route path="/services/:offerId" element={<SiteOfferPage />} />
        <Route path="/services/:offerId/book" element={<SiteToolPage title="Book a visit"><CustomerOfferPage /></SiteToolPage>} />
        <Route path="/diagnosis" element={<HomeDiagnosis standalone />} />
        <Route path="/nearby" element={<SiteToolPage title="Nearby technicians"><QuickRepairPage /></SiteToolPage>} />
        <Route path="/technicians" element={<SiteTechniciansPage />} />
        <Route path="/become-vendor" element={<JoinTechnicianPage />} />
        <Route path="/technicians/:technicianId" element={<TechnicianPage />} />
        <Route path="/categories" element={<SiteCategoriesPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/contact" element={<ContactPage />} />
        {/* Sign-in, registration, and technician application */}
        <Route path="/login" element={user ? <Navigate to={state?.technicianRequested && isCustomer ? '/technician-application' : '/'} state={{ resume: canResume ? returnTo : null }} replace /> : <AccountPage />} />
        <Route path="/register" element={checking ? <RouteLoading message="Checking your session." /> : user ? <Navigate to="/" replace /> : <RegisterPage />} />
        <Route path="/technician-application" element={checking ? <RouteLoading message="Checking your session." /> : isAdmin ? <Navigate to="/" replace /> : user ? <TechnicianApplicationPage /> : signIn} />
        {/* Customer profile routes */}
        <Route path="/profile" element={checking ? <RouteLoading message="Checking your session." /> : isCustomer ? <CustomerProfileLayout /> : user ? <Navigate to="/" replace /> : signIn}>
          <Route index element={<CustomerAccountPage />} />
          <Route path="bookings" element={<CustomerBookingsPage />} />
          <Route path="bookings/:bookingId/pay" element={<CustomerDepositPage />} />
          <Route path="bookings/:bookingId/replacement" element={<ReplacementBookingPage />} />
          <Route path="bookings/:bookingId/invoice" element={<CustomerInvoicePage />} />
          <Route path="favorites" element={<CustomerFavoritesPage />} />
          <Route path="messages/:recordId?" element={<SupportMessagesPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>
        {/* Redirects for existing customer links */}
        {customerRouteRedirects.map(([from, to]) => (
          <Route key={from} path={from} element={<Navigate to={to} replace />} />
        ))}
        <Route path="/customer/services/:offerId" element={<OfferBookingRedirect />} />
        {/* Technician workspace routes */}
        <Route path="/vendor" element={checking ? <RouteLoading message="Checking your session." /> : isVendor ? <VendorLayout /> : user ? <Navigate to="/" replace /> : signIn}>
          <Route index element={<VendorDashboardPage />} />
          <Route path="services" element={<VendorServicesPage />} />
          <Route path="bookings" element={<VendorBookingsPage />} />
          <Route path="availability" element={<VendorAvailabilityPage />} />
          <Route path="coverage" element={<VendorCoveragePage />} />
          <Route path="dispatch" element={<VendorDispatchPage />} />
          <Route path="portfolio" element={<VendorPortfolioPage />} />
          <Route path="messages/:recordId?" element={<VendorMessagesPage />} />
          <Route path="notifications" element={<NotificationsPage dashboard />} />
          <Route path="wallet" element={<VendorWalletPage />} />
          <Route path="account" element={<VendorAccountPage />} />
          <Route path="account/personal" element={<VendorPersonalDetailsPage />} />
        </Route>
        {/* Admin dashboard routes */}
        <Route path="/admin/login" element={isAdmin ? <Navigate to={adminReturnPath(returnTo)} replace /> : <AccountPage admin />} />
        <Route element={checking ? <RouteLoading message="Checking your session." /> : isAdmin ? <AdminLayout /> : adminSignIn}>
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/notifications" element={<NotificationsPage dashboard />} />
          {adminPages.map(([path, Page]) => (
            <Route key={path} path={`/admin/${path}`} element={<Page onSessionExpired={expireSession} />} />
          ))}
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default AppRoutes
