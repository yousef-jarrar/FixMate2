import adminStyles from '../admin.module.css'
import { useAdminLocale } from '../adminLocale'
import AdminIconAction from '../shared/AdminIconAction'
import { Link, useSearchParams } from 'react-router-dom'
import BookingDepositSettings from './BookingDepositSettings'
import BookingFilters from './BookingFilters'
import { selectedBookingFilters } from '../../shared/bookingFilters'
import BookingList from '../../shared/BookingList'
import { bookingUrls } from '../../api/bookings'
import useAdminQuery from '../useAdminQuery'
import bookingsStyles from './bookings.module.css'

function bookingSearch(filters, view, page = 1) {
  const params = new URLSearchParams(filters)

  if (view === 'full') params.set('full', '1')
  if (view === 'archived') params.set('archived', '1')
  if (page > 1) params.set('page', String(page))

  return params
}

function Pagination({ pagination, pageLink }) {
  const { t } = useAdminLocale()
  const { current_page: current, last_page: last } = pagination
  if (current > last) {
    return <AdminIconAction icon="last" label="Go to last page" directional to={pageLink(last)} />
  }
  if (last <= 1) return null

  return (
    <nav aria-label={t('Bookings pagination')} className={bookingsStyles['bookings-pagination']}>
      {current > 1 && <AdminIconAction icon="back" label="Previous" directional to={pageLink(current - 1)} rel="prev" />}
      <span>{t('Page {current} of {last}', { current, last })}</span>
      {current < last && <AdminIconAction icon="next" label="Next" directional to={pageLink(current + 1)} rel="next" />}
    </nav>
  )
}

export default function BookingsPage({ onSessionExpired }) {
  const { t, language } = useAdminLocale()
  const [search, setSearch] = useSearchParams()
  const filters = selectedBookingFilters(search)

  const view = search.get('archived') === '1' ? 'archived' : search.get('full') === '1' ? 'full' : 'recent'
  const requestedPage = Number(search.get('page'))
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const query = bookingSearch(filters, view, page)
  const endpoint = query.size ? bookingUrls.adminBookings + '?' + query : bookingUrls.adminBookings
  const { status, data, latestData, errors, retry } = useAdminQuery(endpoint, onSessionExpired)

  function applyFilters(event) {
    event.preventDefault()
    const selected = selectedBookingFilters(new FormData(event.currentTarget))
    const next = bookingSearch(selected, view)
    if (next.toString() === search.toString()) retry()
    else setSearch(next)
  }

  function pageLink(number) {
    return { search: bookingSearch(filters, view, number).toString() }
  }

  return (
    <div className={bookingsStyles['booking-list-page']}>
      <header className={`${bookingsStyles['booking-detail-hero']} ${bookingsStyles['booking-list-hero']}`}>
        <h1>{t('Bookings')}</h1>
        <nav aria-label={t('Booking history')} className={bookingsStyles['bookings-views']}>
          {[
            ['recent', 'Recent bookings'],
            ['full', 'Full history'],
            ['archived', 'Archived'],
          ].map(([value, label]) => (
            <Link key={value} to={{ search: bookingSearch(filters, value).toString() }}
              aria-current={value === view ? 'page' : undefined}>{t(label)}</Link>
          ))}
        </nav>
      </header>

      <BookingFilters
        key={filters.toString()}
        filters={filters}
        statuses={latestData?.statuses}
        clearTo={{ search: bookingSearch({}, view).toString() }}
        onSubmit={applyFilters}
      />
      {status === 'ready' && view !== 'archived' && (
        <details className={`${adminStyles['dashboard-panel']} ${bookingsStyles['booking-list-settings']}`} data-dashboard-panel="">
          <summary>{t('Booking settings')}</summary>
          <BookingDepositSettings percentage={data.depositPercentage} rapidFee={data.rapidFee} onSessionExpired={onSessionExpired} />
        </details>
      )}

      {status === 'loading' && <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="status">{t('Loading bookings.')}</p>}
      {status === 'forbidden' && <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="alert">{t('Administrator access is required.')}</p>}
      {status === 'error' && (
        <div className={adminStyles['dashboard-message']} data-dashboard-message="">
          {errors ? (
            <ul className={bookingsStyles['bookings-errors']} role="alert">
              {Object.entries(errors).map(([field, messages]) => <li key={field} dir="auto">{messages.join(' ')}</li>)}
            </ul>
          ) : (
            <>
              <p role="alert">{t('The bookings could not be loaded.')}</p>
              <AdminIconAction icon="retry" label="Try again" onClick={retry} />
            </>
          )}
        </div>
      )}
      {status === 'ready' && (
        <section className={bookingsStyles['bookings-results']} aria-labelledby="bookings-results-heading">
          <div className={adminStyles['dashboard-panel-heading']} data-dashboard-panel-heading="">
            <h2 id="bookings-results-heading">{t('Booking list')}</h2>
            <span><bdi>{data.pagination.total.toLocaleString(language === 'ar' ? 'ar-JO' : 'en-JO')}</bdi> {data.pagination.total === 1 ? t('result') : t('results')}</span>
          </div>
          <BookingList bookings={data.data} label="Booking list" empty="No bookings match the current view."
            details={booking => <div><dt>{t('Technician')}</dt><dd><bdi>{booking.technician_name || '–'}</bdi></dd></div>}
            actions={booking => <AdminIconAction icon="next" label="Full booking record" showLabel
              to={{ pathname: `/admin/bookings/${booking.id}`, search: query.toString() }} />} />
          <Pagination pagination={data.pagination} pageLink={pageLink} />
        </section>
      )}
    </div>
  )
}
