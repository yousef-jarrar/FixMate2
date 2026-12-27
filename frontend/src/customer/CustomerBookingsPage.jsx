import EmptyIllustration from '../shared/EmptyIllustration'
import experience from '../shared/experience.module.css'
import CardSkeleton from '../shared/CardSkeleton'
import BookingTimeline from '../shared/BookingTimeline'
import adminStyles from '../admin/admin.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import customerStyles from './customer.module.css'
import bookingNoticeStyles from '../shared/booking-notice.module.css'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'
import BookingNotice from '../shared/BookingNotice'
import BookingCallLink from '../shared/BookingCallLink'
import useSiteLanguage from '../shared/useSiteLanguage'
import { useEffect } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import { amount, label } from '../admin/shared/adminDisplay'
import { bookingUrls } from '../api/bookings'
import useAdminQuery from '../admin/useAdminQuery'
import RecordPagination from '../shared/RecordPagination'
import { formatBookingAppointment } from '../shared/bookingAppointment'
import useAuth from '../useAuth'
import CustomerQueryState from './CustomerQueryState'
import CustomerBookingActions from './CustomerBookingActions'
import bookingActionsStyles from '../shared/booking-actions.module.css'
import customerBookingsStyles from './customer-bookings.module.css'

function BookingAppointment({ booking, language, t }) {
  const { date, time } = formatBookingAppointment(booking, language)
  return <div className={customerBookingsStyles['customer-booking-appointment']}>
    <dt>{t('Appointment (Amman)')}</dt>
    <dd>
      <span className={customerBookingsStyles['customer-booking-calendar']}><AdminIcon name="bookings" size={20} /></span>
      <div>
        <time dateTime={booking.booking_date}>{date}</time>
        <span className={customerBookingsStyles['customer-booking-hours']}><bdi>{time}</bdi></span>
      </div>
    </dd>
  </div>
}

function CustomerBookingCard({ booking, onChanged }) {
  const { t, language } = useSiteLanguage()
  const status = booking.status === 'pending' ? 'Awaiting technician'
    : booking.awaiting_deposit ? 'Awaiting payment' : booking.status === 'completed' ? 'Task completed and paid in full'
      : label(booking.status)

  return <li className={customerBookingsStyles['customer-booking-card']}>
    <details className={customerBookingsStyles['customer-booking-details']}>
      <summary>
        <span className={customerBookingsStyles['customer-booking-card-heading']}><bdi>{booking.service_name}</bdi></span>
        <strong className={customerBookingsStyles['customer-booking-price']}><bdi>{amount(booking.original_price)}</bdi></strong>
        <span className={customerBookingsStyles['customer-booking-toggle']}>
          <span className={customerBookingsStyles['customer-booking-more']}>{t('Show more')}</span>
          <span className={customerBookingsStyles['customer-booking-less']}>{t('Show less')}</span>
          <AdminIcon name="more" size={18} />
        </span>
      </summary>
      <div className={customerBookingsStyles['customer-booking-details-body']}>
        <BookingTimeline booking={booking} />
        <dl>
          <BookingAppointment booking={booking} language={language} t={t} />
          <div><dt>{t('Technician')}</dt><dd><bdi>{booking.technician || '—'}</bdi></dd></div>
          <div><dt>{t('Area')}</dt><dd><bdi>{booking.visit_area || '—'}</bdi></dd></div>
          <div><dt>{t('Status')}</dt><dd><span className={recordsStyles['admin-status']} data-admin-status="" data-status={booking.status}>{t(status)}</span></dd></div>
        </dl>
        <div className={customerBookingsStyles['customer-booking-next']}>
          <h3>{t('Next step')}</h3>
          {booking.can_message && <Link className={customerStyles['customer-action']} data-customer-action="" to={'/profile/messages/booking-' + booking.id}><AdminIcon name="messages" size={17} />{t('Message technician')}</Link>}
          <BookingCallLink phone={booking.contact_phone} label={t('Call technician')} />
          <CustomerBookingActions booking={booking} onChanged={onChanged} />
        </div>
      </div>
    </details>
  </li>
}

function CustomerBookingResults({ queryString, hasSearch, onPageChange }) {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const bookings = useAdminQuery(bookingUrls.customerBookings + '?' + queryString, expireSession)
  const { retry } = bookings
  const data = bookings.data ?? bookings.latestData

  useEffect(() => {
    const timer = window.setInterval(retry, 30000)
    window.addEventListener('focus', retry)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', retry) }
  }, [retry])

  return <>
    {!data && bookings.status === 'loading' && <CardSkeleton label={t('Loading bookings.')} />}
    {bookings.status !== 'loading' &&
      <CustomerQueryState query={bookings} loading="Loading bookings." error="Could not load your bookings." />}
    {data && <>
      {data.data.length > 0 ? <ul className={customerBookingsStyles['customer-booking-cards']} aria-label={t('My bookings')}>
        {data.data.map(booking => <CustomerBookingCard key={booking.id} booking={booking} onChanged={retry} />)}
      </ul> : <p className={customerBookingsStyles['customer-booking-empty']}><EmptyIllustration type="booking" />{t(hasSearch ? 'No bookings match this search.' : 'You have no bookings yet.')}</p>}
      <RecordPagination pagination={data.meta} label="Booking pages" onPageChange={onPageChange} />
    </>}
  </>
}

export default function CustomerBookingsPage() {
  const { t } = useSiteLanguage()
  const { state } = useLocation()
  const [filters, setFilters] = useSearchParams()
  const queryString = filters.toString()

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
      <header className={adminStyles['dashboard-heading']} data-dashboard-heading="">
        <h1>{t('My bookings')}</h1>
        <Link className={customerStyles['customer-action']} data-customer-action="" to="/services">{t('Browse services')}</Link>
      </header>
      {state?.booked && <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="status"><span className={experience.success} aria-hidden="true">✓</span>{t("Request sent. You can track the technician’s response here.")}</p>}
      <section className={`${adminStyles['dashboard-panel']} ${recordsStyles['admin-record-results']} ${bookingActionsStyles['booking-actions-table']} ${bookingNoticeStyles['booking-actions-table']}`} data-dashboard-panel="" aria-label={t('My bookings')}>
        <BookingNotice title={t('Deposit and cancellation')}><p>{t('A paid demo deposit is refundable during the first 30 minutes after technician approval. After that, the deposit is retained if you cancel. If the technician cancels, you receive the full demo deposit.')}</p></BookingNotice>
        {filters.has('booking') && <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to="/profile/bookings">{t('View all bookings')}</Link>}
        <div className={`${recordsStyles['admin-record-field']} ${customerStyles['customer-booking-search']}`} data-admin-record-field="">
          <label htmlFor="customer-booking-search">{t('Search by service')}</label>
          <input type="search" id="customer-booking-search" value={filters.get('search') ?? ''} maxLength={100}
            onChange={event => search(event.target.value)} />
        </div>
        <CustomerBookingResults key={queryString} queryString={queryString}
          hasSearch={filters.has('search')} onPageChange={changePage} />
      </section>
    </>
  )
}
