import { useAdminLocale } from './adminLocale'
import AdminIconAction from './shared/AdminIconAction'
import { label } from './shared/adminDisplay'

export function WeeklyBookings({ chart }) {
  const { t } = useAdminLocale()
  const maximum = Math.max(1, ...chart.values)
  const total = chart.values.reduce((sum, value) => sum + value, 0)

  return (
    <section className="dashboard-panel admin-chart-card" aria-labelledby="weekly-bookings">
      <div className="admin-chart-heading">
        <div>
          <h2 id="weekly-bookings">{t('Booking activity')}</h2>
          <p>{t('Last 7 days')}</p>
        </div>
        <strong className="admin-chart-total"><bdi>{total.toLocaleString('en-JO')}</bdi></strong>
      </div>
      <ul className="admin-booking-chart" aria-label={t('Booking count by date')}>
        {chart.labels.map((date, index) => {
          const value = chart.values[index]
          return (
            <li key={date} style={{ '--bar-size': `${value / maximum * 100}%` }}>
              <bdi className="admin-bar-count">{value}</bdi>
              <span className="admin-bar-track" aria-hidden="true"><span /></span>
              <bdi className="admin-bar-date">{date}</bdi>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function BookingStatuses({ chart, bookingsUrl = '/admin/bookings' }) {
  const { t } = useAdminLocale()
  const total = chart.values.reduce((sum, value) => sum + value, 0)

  return (
    <section className="dashboard-panel" aria-labelledby="booking-statuses">
      <div className="admin-section-heading">
        <h2 id="booking-statuses">{t('Bookings by status')}</h2>
        <AdminIconAction icon="bookings" label="View bookings" to={bookingsUrl} />
      </div>
      {total === 0 ? <p>{t('No bookings yet.')}</p> : (
        <ul className="admin-status-chart">
          {chart.labels.map((status, index) => {
            const value = chart.values[index]
            return (
              <li key={status} style={{ '--bar-size': `${value / total * 100}%` }}>
                <span>{t(label(status))}</span>
                <strong><bdi>{value.toLocaleString('en-JO')}</bdi></strong>
                <span className="admin-status-track" aria-hidden="true"><span /></span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

