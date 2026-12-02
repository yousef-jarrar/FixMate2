import { useAdminLocale } from '../adminLocale'
import AdminIconAction from '../shared/AdminIconAction'
import { Link, useSearchParams } from 'react-router-dom'
import BookingDepositSettings from './BookingDepositSettings'
import BookingFilters from './BookingFilters'
import BookingTable from './BookingTable'
import useAdminQuery from '../useAdminQuery'
import './bookings.css'

const filterKeys = ['q', 'status', 'from', 'to']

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
    <nav aria-label={t('Bookings pagination')} className="bookings-pagination">
      {current > 1 && <AdminIconAction icon="back" label="Previous" directional to={pageLink(current - 1)} rel="prev" />}
      <span>{t('Page {current} of {last}', { current, last })}</span>
      {current < last && <AdminIconAction icon="next" label="Next" directional to={pageLink(current + 1)} rel="next" />}
    </nav>
  )
}

export default function BookingsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  const [search, setSearch] = useSearchParams()
  const filters = new URLSearchParams()
  for (const key of filterKeys) {
    const value = search.get(key)
    if (value) filters.set(key, value)
  }

  const view = search.get('archived') === '1' ? 'archived' : search.get('full') === '1' ? 'full' : 'recent'
  const requestedPage = Number(search.get('page'))
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const query = bookingSearch(filters, view, page)
  const endpoint = query.size ? `/api/admin/bookings?${query}` : '/api/admin/bookings'
  const { status, data, latestData, errors, retry } = useAdminQuery(endpoint, onSessionExpired)

  function applyFilters(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const selected = new URLSearchParams()

    for (const key of filterKeys) {
      const value = form.get(key)?.trim()
      if (value) selected.set(key, value)
    }
    const next = bookingSearch(selected, view)
    if (next.toString() === search.toString()) retry()
    else setSearch(next)
  }

  function pageLink(number) {
    return { search: bookingSearch(filters, view, number).toString() }
  }

  return (
    <>
      <header className="dashboard-heading">
        <h1>{t('Bookings')}</h1>
      </header>

      <nav aria-label={t('Booking history')} className="bookings-views">
        {[
          ['recent', t('Recent bookings')],
          ['full', t('Full history')],
          ['archived', t('Archived')],
        ].map(([value, label]) => (
          <Link
            key={value}
            to={{ search: bookingSearch(filters, value).toString() }}
            aria-current={value === view ? 'page' : undefined}
          >
            {t(label)}
          </Link>
        ))}
      </nav>

      {status === 'ready' && view !== 'archived' && (
        <BookingDepositSettings percentage={data.depositPercentage} onSessionExpired={onSessionExpired} />
      )}

      <BookingFilters
        key={filters.toString()}
        filters={filters}
        statuses={latestData?.statuses}
        clearTo={{ search: bookingSearch({}, view).toString() }}
        onSubmit={applyFilters}
      />

      {status === 'loading' && <p className="dashboard-message" role="status">{t('Loading bookings.')}</p>}
      {status === 'forbidden' && <p className="dashboard-message" role="alert">{t('Administrator access is required.')}</p>}
      {status === 'error' && (
        <div className="dashboard-message">
          {errors ? (
            <ul className="bookings-errors" role="alert">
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
        <section className="dashboard-panel bookings-results" aria-labelledby="bookings-results-heading">
          <div className="dashboard-panel-heading">
            <h2 id="bookings-results-heading">{t('Booking list')}</h2>
            <span>{data.pagination.total.toLocaleString('en-JO')} {data.pagination.total === 1 ? t('result') : t('results')}</span>
          </div>
          <BookingTable bookings={data.data} listSearch={bookingSearch(filters, view, page).toString()} />
          <Pagination pagination={data.pagination} pageLink={pageLink} />
        </section>
      )}
    </>
  )
}
