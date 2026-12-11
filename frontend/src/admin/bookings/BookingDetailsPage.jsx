import adminStyles from '../admin.module.css'
import { useAdminLocale } from '../adminLocale'
import AdminIcon from '../shared/AdminIcon'
import AdminIconAction from '../shared/AdminIconAction'
import { Link, useLocation, useParams } from 'react-router-dom'
import { bookingUrls } from '../../api/bookings'
import useAdminQuery from '../useAdminQuery'
import BookingArchive from './BookingArchive'
import BookingDetails from './BookingDetails'
import bookingsStyles from './bookings.module.css'

export default function BookingDetailsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  const { bookingId } = useParams()
  const { search } = useLocation()
  const { status, data, httpStatus, retry } = useAdminQuery(
    bookingUrls.adminBooking(bookingId),
    onSessionExpired,
  )
  const booking = data?.data
  const backSearch = search || (booking?.archived_at ? '?archived=1' : '')

  return (
    <div className={bookingsStyles['booking-detail-page']}>
      <div className={bookingsStyles['booking-detail-toolbar']}>
        <Link className={bookingsStyles['booking-detail-back']} to={{ pathname: '/admin/bookings', search: backSearch }}>
          <AdminIcon name="back" size={18} />
          {t('Back to bookings')}
        </Link>
        {booking && !booking.archived_at && (
          <BookingArchive bookingId={booking.id} onArchived={retry} onSessionExpired={onSessionExpired} />
        )}
      </div>
      {!booking && <h1>{t('Booking details')}</h1>}
      {status === 'loading' && <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="status">{t('Loading booking details.')}</p>}
      {status === 'forbidden' && (
        <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="alert">{t('Administrator access is required.')}</p>
      )}
      {status === 'error' && (
        <div className={adminStyles['dashboard-message']} data-dashboard-message="">
          <p role="alert">{httpStatus === 404 ? t('Booking not found.') : t('Could not load the booking.')}</p>
          {httpStatus !== 404 && <AdminIconAction icon="retry" label="Try again" onClick={retry} />}
        </div>
      )}
      {booking && <BookingDetails booking={booking} />}
    </div>
  )
}
