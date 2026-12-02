import { Link, useLocation, useParams } from 'react-router-dom'
import useAdminQuery from '../useAdminQuery'
import BookingArchive from './BookingArchive'
import BookingDetails from './BookingDetails'
import './bookings.css'

export default function BookingDetailsPage({ onSessionExpired }) {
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
          <p>Booking #{booking?.id ?? bookingId}</p>
          <h1 dir="auto">{booking?.service_name || 'Booking details'}</h1>
        </div>
        <Link className="bookings-button" to={{ pathname: '/admin/bookings', search: backSearch }}>
          Back to bookings
        </Link>
      </header>
      {status === 'loading' && <p className="dashboard-message" role="status">Loading booking details.</p>}
      {status === 'forbidden' && (
        <p className="dashboard-message" role="alert">Administrator access is required.</p>
      )}
      {status === 'error' && (
        <div className="dashboard-message">
          <p role="alert">{httpStatus === 404 ? 'Booking not found.' : 'Could not load the booking.'}</p>
          {httpStatus !== 404 && <button type="button" onClick={retry}>Try again</button>}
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
