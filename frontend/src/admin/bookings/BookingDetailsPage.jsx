import { useAdminLocale } from '../adminLocale'
import AdminIconAction from '../shared/AdminIconAction'
import { useLocation, useParams } from 'react-router-dom'
import useAdminQuery from '../useAdminQuery'
import BookingArchive from './BookingArchive'
import BookingDetails from './BookingDetails'
import './bookings.css'

export default function BookingDetailsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  const { bookingId } = useParams()
  const { search } = useLocation()
  const { status, data, httpStatus, retry } = useAdminQuery(
    `/api/admin/bookings/${encodeURIComponent(bookingId)}`,
    onSessionExpired,
  )
  const booking = data?.data
  const backSearch = search || (booking?.archived_at ? '?archived=1' : '')

  return (
    <>
      <header className="dashboard-heading">
        <div>
          <p>{t('Booking #{id}', { id: booking?.id ?? bookingId })}</p>
          <h1 dir="auto">{booking?.service_name || t('Booking details')}</h1>
        </div>
        <AdminIconAction icon="back" label="Back to bookings" directional to={{ pathname: '/admin/bookings', search: backSearch }} />
      </header>
      {status === 'loading' && <p className="dashboard-message" role="status">{t('Loading booking details.')}</p>}
      {status === 'forbidden' && (
        <p className="dashboard-message" role="alert">{t('Administrator access is required.')}</p>
      )}
      {status === 'error' && (
        <div className="dashboard-message">
          <p role="alert">{httpStatus === 404 ? t('Booking not found.') : t('Could not load the booking.')}</p>
          {httpStatus !== 404 && <AdminIconAction icon="retry" label="Try again" onClick={retry} />}
        </div>
      )}
      {booking && (
        <>
          <BookingDetails booking={booking} />
          {!booking.archived_at && (
            <div className="booking-detail-actions">
              <BookingArchive bookingId={booking.id} onArchived={retry} onSessionExpired={onSessionExpired} />
            </div>
          )}
        </>
      )}
    </>
  )
}
