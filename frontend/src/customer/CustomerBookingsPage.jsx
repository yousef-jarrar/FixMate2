import BookingNotice from '../shared/BookingNotice'
import useSiteLanguage from '../shared/useSiteLanguage'
import { useEffect } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import AdminTable from '../admin/shared/AdminTable'
import { label } from '../admin/shared/adminDisplay'
import useAdminQuery from '../admin/useAdminQuery'
import RecordPagination from '../shared/RecordPagination'
import useAuth from '../useAuth'
import CustomerQueryState from './CustomerQueryState'
import CustomerBookingActions from './CustomerBookingActions'
import '../shared/booking-actions.css'

const columns = t => [
  ['Service', booking => <strong dir="auto">{booking.service_name}</strong>],
  ['Technician', booking => <bdi>{booking.technician}</bdi>],
  ['Appointment (Amman)', booking => <><bdi>{booking.booking_date}</bdi><br /><bdi>{booking.start_time.slice(0, 5)} – {booking.end_time.slice(0, 5)}</bdi></>],
  ['Area', booking => <bdi>{booking.visit_area || '—'}</bdi>],
  ['Price', booking => <bdi>{booking.original_price} {t('JOD')}</bdi>],
  ['Status', booking => <span className="admin-status" data-status={booking.status}>{t(booking.status === 'pending' ? 'Awaiting technician'
    : booking.awaiting_deposit ? 'Awaiting payment' : booking.status === 'completed' ? 'Task completed and paid in full'
      : label(booking.status))}</span>],
]

export default function CustomerBookingsPage() {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const { state } = useLocation()
  const [filters, setFilters] = useSearchParams()
  const bookings = useAdminQuery('/api/customer/bookings?' + filters, expireSession)
  const { retry } = bookings
  const bookingColumns = [...columns(t), ['Next step', booking => <CustomerBookingActions booking={booking} onChanged={bookings.retry} />]]
    .map(([heading, cell]) => [t(heading), cell])

  useEffect(() => {
    const timer = window.setInterval(retry, 30000)
    window.addEventListener('focus', retry)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', retry) }
  }, [retry])

  function search(value) {
    setFilters(value ? { search: value } : {}, { replace: true })
  }

  function changePage(page) {
    const next = new URLSearchParams(filters)
    next.set('page', page)
    setFilters(next)
  }

  return (
    <>
      <header className="dashboard-heading">
        <h1>{t('My bookings')}</h1>
        <Link className="customer-action" to="/services">{t('Browse services')}</Link>
      </header>
      {state?.booked && <p className="dashboard-message" role="status">{t("Request sent. You can track the technician’s response here.")}</p>}
      <section className="dashboard-panel admin-record-results booking-actions-table" aria-label={t('My bookings')}>
        <BookingNotice title={t('Deposit and cancellation')}><p>{t('A paid demo deposit is refundable during the first 30 minutes after technician approval. After that, the deposit is retained if you cancel. If the technician cancels, you receive the full demo deposit.')}</p></BookingNotice>
        {filters.has('booking') && <Link className="site-text-link" to="/profile/bookings">{t('View all bookings')}</Link>}
        <div className="admin-record-field customer-booking-search">
          <label htmlFor="customer-booking-search">{t('Search by service')}</label>
          <input type="search" id="customer-booking-search" value={filters.get('search') ?? ''} maxLength={100}
            onChange={event => search(event.target.value)} />
        </div>
        <CustomerQueryState query={bookings} loading="Loading bookings." error="Could not load your bookings." />
        {bookings.status === 'ready' && (
          <>
            <AdminTable label="My bookings" columns={bookingColumns} rows={bookings.data.data}
              emptyMessage={filters.get('search') ? 'No bookings match this search.' : 'You have no bookings yet.'} />
            <RecordPagination pagination={bookings.data.meta} label="Booking pages" onPageChange={changePage} />
          </>
        )}
      </section>
    </>
  )
}
