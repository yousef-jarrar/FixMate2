import { notify } from '../shared/interactions'
import AdminIcon from '../admin/shared/AdminIcon'
import adminStyles from '../admin/admin.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAdminLocale } from '../admin/adminLocale'
import AdminIconAction from '../admin/shared/AdminIconAction'
import BookingFilters from '../admin/bookings/BookingFilters'
import { amount } from '../admin/shared/adminDisplay'
import BookingList from '../shared/BookingList'
import { formatBookingAppointment } from '../shared/bookingAppointment'
import BookingLocation from '../shared/BookingLocation'
import BookingCallLink from '../shared/BookingCallLink'
import RecordPagination from '../shared/RecordPagination'
import { confirmCancellation } from '../shared/bookingDialogs'
import { selectedBookingFilters } from '../shared/bookingFilters'
import { bookingUrls } from '../api/bookings'
import useVendorRecords from './useVendorRecords'
import bookingsStyles from '../admin/bookings/bookings.module.css'

const statuses = [
  'pending', 'awaiting_payment', 'confirmed', 'paid', 'in_progress', 'awaiting_balance',
  'completed', 'cancelled', 'rejected', 'expired', 'objection_pending', 'refunded', 'closed',
]

function VendorBookingActions({ booking, records }) {
  const { t, language } = useAdminLocale()
  if (booking.status === 'pending') {
    return <>
      <AdminIconAction icon="check" label="Accept booking" showLabel disabled={records.saving}
        onClick={async () => {
          if (await records.change('patch', booking.id, { status: 'approved' })) notify(language === 'ar' ? 'تم قبول الطلب' : 'Request accepted')
        }} />
      <AdminIconAction icon="close" danger label="Decline booking" showLabel disabled={records.saving}
        onClick={() => records.change('patch', booking.id, { status: 'rejected' })} />
    </>
  }

  return <>
    {booking.can_message && <AdminIconAction icon="messages" label="Message customer" showLabel to={'/vendor/messages/booking-' + booking.id} />}
    <BookingCallLink phone={booking.contact_phone} label={t('Call customer')} />
    {booking.can_cancel && (
      <AdminIconAction icon="cancellations" label="Cancel booking" danger showLabel disabled={records.saving} onClick={async () => {
        if (await confirmCancellation(t, 'Cancel this booking and return any demo deposit to the customer?')) {
          records.change('post', booking.id + '/cancel')
        }
      }} />
    )}
    {booking.can_complete && <AdminIconAction icon="check" label="Confirm visit" showLabel disabled={records.saving}
      onClick={() => records.change('post', booking.id + '/complete')} />}
    {booking.earnings && <AdminIconAction icon="wallet" label="View earnings" showLabel to="/vendor/wallet" />}
    {booking.status === 'in_progress' && booking.marked_complete && (
      <p>{t('Waiting for customer completion confirmation.')}</p>
    )}
  </>
}

function VendorBookingResults({ query, view }) {
  const { t, language } = useAdminLocale()
  const records = useVendorRecords(bookingUrls.vendorBookings, query ? '?' + query : '')
  const { listing, reload } = records

  useEffect(() => {
    const timer = window.setInterval(reload, 30000)
    window.addEventListener('focus', reload)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', reload)
    }
  }, [reload])

  return <section className={bookingsStyles['bookings-results']} aria-labelledby="vendor-booking-results" aria-busy={records.saving || listing.loading}>
    <div className={adminStyles['dashboard-panel-heading']} data-dashboard-panel-heading="">
      <h2 id="vendor-booking-results">{t('Booking list')}</h2>
      {listing.pagination && <span><bdi>{listing.pagination.total.toLocaleString(language === 'ar' ? 'ar-JO' : 'en-JO')}</bdi> {listing.pagination.total === 1 ? t('result') : t('results')}</span>}
    </div>
    {records.error && <p className={`${adminStyles['dashboard-message']} ${recordsStyles['admin-record-error']}`} data-dashboard-message="" role="alert">{t(records.error)}</p>}
    {listing.loading && <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="status">{t('Loading bookings.')}</p>}
    {listing.error && <div className={adminStyles['dashboard-message']} data-dashboard-message="">
      <p role="alert">{t(listing.error)}</p>
      <AdminIconAction icon="retry" label="Try again" onClick={reload} />
    </div>}
    {listing.items && <>
      <BookingList bookings={listing.items} label="Booking list" approvalAwaitsPayment
        empty={view === 'past' ? 'No matching past appointments.' : 'No matching current appointments.'}
        appointment={booking => {
          const { date, time } = formatBookingAppointment(booking, language)
          return <><time dateTime={booking.booking_date}><bdi>{date}</bdi></time>
            {time && <small><bdi>{time}</bdi> · {t('Amman time')}</small>}</>
        }}
        details={booking => <>
          {booking.visit_area && <div><dt>{t('Visit location')}</dt><dd dir="auto">{booking.visit_area}</dd></div>}
          {booking.earnings && <div>
            <dt>{t('Net earnings')}</dt>
            <dd><bdi>{amount(booking.earnings.technician_net)}</bdi>
              <small>{t('Platform commission')} <bdi>{amount(booking.earnings.platform_commission)}</bdi></small>
            </dd>
          </div>}
        </>}
        visit={booking => (booking.visit_notes || booking.location || booking.replacement_summary) && (
          <div className={bookingsStyles['booking-card-visit']}>
            {booking.replacement_summary && <div>
              <strong>{t('Reviewed request summary')}</strong>
              <p dir="auto">{booking.replacement_summary}</p>
            </div>}
            {booking.visit_notes && <p dir="auto">{booking.visit_notes}</p>}
            {booking.location && <BookingLocation location={booking.location} />}
          </div>
        )}
        actions={booking => <VendorBookingActions booking={booking} records={records} />} />
      <RecordPagination pagination={listing.pagination} onPageChange={records.setPage} label="Bookings pagination" />
    </>}
  </section>
}

export default function VendorBookingsPage() {
  const { t } = useAdminLocale()
  const [search, setSearch] = useSearchParams()
  const filters = selectedBookingFilters(search)
  const view = search.get('view') === 'past' ? 'past' : 'current'
  const query = new URLSearchParams(filters)
  query.set('view', view)

  function viewLink(nextView) {
    const params = new URLSearchParams(filters)
    if (nextView === 'past') params.set('view', nextView)
    return { search: params.toString() }
  }

  function applyFilters(event) {
    event.preventDefault()
    const next = selectedBookingFilters(new FormData(event.currentTarget))
    if (view === 'past') next.set('view', view)
    setSearch(next)
  }

  return <div className={bookingsStyles['booking-list-page']}>
    <header data-vendor-banner="" className={`${bookingsStyles['booking-detail-hero']} ${bookingsStyles['booking-list-hero']}`}><h1><AdminIcon name="bookings" size={22} />{t('Bookings')}</h1></header>
    <nav className={bookingsStyles['vendor-bookings-views']} aria-label={t('Booking views')}>
      <Link to={viewLink('current')} aria-current={view === 'current' ? 'page' : undefined}>{t('Current appointments')}</Link>
      <Link to={viewLink('past')} aria-current={view === 'past' ? 'page' : undefined}>{t('Past appointments')}</Link>
    </nav>
    <BookingFilters key={`filter:${query}`} filters={filters} statuses={statuses} searchHint="ID, customer, or service"
      clearTo={{ search: view === 'past' ? '?view=past' : '' }} onSubmit={applyFilters} />
    <VendorBookingResults key={`results:${query}`} query={query.toString()} view={view} />
  </div>
}
