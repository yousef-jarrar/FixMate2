import { useAdminLocale } from '../adminLocale'
import AdminIcon from '../shared/AdminIcon'
import AdminIconAction from '../shared/AdminIconAction'
import { adminDate, amount, label } from '../shared/adminDisplay'
import BookingLocation from '../../shared/BookingLocation'
import adminStyles from '../admin.module.css'
import bookingsStyles from './bookings.module.css'
import recordsStyles from '../shared/records.module.css'

const eventLabels = {
  created: 'Booking created',
  approved: 'Booking approved',
  customer_completed: 'Customer confirmed completion',
  technician_completed: 'Technician confirmed completion',
  completed: 'Booking completed',
  cancelled: 'Booking cancelled',
}

function BookingTime({ value }) {
  return value ? <time dateTime={value}>{adminDate(value)}</time> : '–'
}

function DetailField({ label, children }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>
}

function BookingSectionTitle({ icon, id, children }) {
  return <h2 className={bookingsStyles['booking-section-title']} id={id}><AdminIcon name={icon} />{children}</h2>
}

function BookingFinances({ booking }) {
  const { t } = useAdminLocale()
  const { payment, refund, cancellation, objection_deadline: deadline } = booking
  const refundStatus = refund?.status ?? (Number(cancellation?.refund_amount) > 0 ? 'refunded' : null)

  return (
    <section className={`${adminStyles['dashboard-panel']} ${bookingsStyles['booking-detail-finances']}`} data-dashboard-panel="" aria-labelledby="booking-finances-title">
      <BookingSectionTitle icon="payments" id="booking-finances-title">{t('Payment and refund')}</BookingSectionTitle>
      {payment && (
        <dl className={bookingsStyles['booking-payment-summary']}>
          <DetailField label={t('Payment status')}>
            <span className={recordsStyles['admin-status']} data-admin-status="" data-status={payment.status}>{t(label(payment.status))}</span>
          </DetailField>
          <DetailField label={t('Remaining amount')}><bdi>{amount(payment.remaining_amount)}</bdi></DetailField>
        </dl>
      )}
      <dl className={bookingsStyles['booking-detail-fields']}>
        {!payment && <DetailField label={t('Payment status')}>{t('No payment recorded')}</DetailField>}
        {payment && (
          <>
            <DetailField label={t('Payment ID')}>#{payment.id}</DetailField>
            <DetailField label={t('Initial payment')}>{amount(payment.amount)}</DetailField>
            {payment.paid_at && <DetailField label={t('Paid at')}><BookingTime value={payment.paid_at} /></DetailField>}
            {payment.balance_paid_at && <DetailField label={t('Balance payment')}>
              {amount(payment.balance_paid_amount)}
              <small><BookingTime value={payment.balance_paid_at} /></small>
            </DetailField>}
          </>
        )}
        {booking.earnings && <>
          <DetailField label={t('Platform commission')}>{amount(booking.earnings.platform_commission)}</DetailField>
          <DetailField label={t('Net technician earnings')}>{amount(booking.earnings.technician_net)}</DetailField>
        </>}
        <DetailField label={t('Refund status')}>{refundStatus ? t(label(refundStatus)) : t('No refund request')}</DetailField>
        {refund && (
          <DetailField label={t('Refund reason')}>
            <span dir="auto">{refund.reason || '-'}</span>{' '}
            <AdminIconAction icon="refunds" label="View refunds" to={`/admin/admin-refunds?search=${booking.id}`} />
          </DetailField>
        )}
        {refund?.refund_amount != null && (
          <DetailField label={t('Refund amount')}>{amount(refund.refund_amount)}</DetailField>
        )}
        {deadline && <DetailField label={t('Dispute deadline')}><BookingTime value={deadline} /></DetailField>}
        {cancellation && (
          <>
            <DetailField label={t('Cancellation refund')}>{amount(cancellation.refund_amount)}</DetailField>
            <DetailField label={t('Platform share')}>{amount(cancellation.platform_share)}</DetailField>
            <DetailField label={t('Technician share')}>{amount(cancellation.vendor_share)}</DetailField>
          </>
        )}
      </dl>
    </section>
  )
}

export default function BookingDetails({ booking }) {
  const { t } = useAdminLocale()
  return (
    <div className={bookingsStyles['booking-detail']}>
      {booking.archived_at && (
        <p className={`${adminStyles['dashboard-message']} ${bookingsStyles['booking-archived']}`} data-dashboard-message="" role="status">
          <strong>{t('Archived')}</strong> <BookingTime value={booking.archived_at} />
        </p>
      )}
      <header className={bookingsStyles['booking-detail-hero']}>
        <div className={bookingsStyles['booking-hero-meta']}>
          <span><AdminIcon name="bookings" size={18} />{t('Booking #{id}', { id: booking.id })}</span>
          <span className={recordsStyles['admin-status']} data-admin-status="" data-status={booking.status}>{t(label(booking.status))}</span>
        </div>
        <h1 dir="auto">{booking.service_name || t('Booking details')}</h1>
        {booking.service_description && <p className={bookingsStyles['booking-service-description']} dir="auto">{booking.service_description}</p>}
        <dl className={bookingsStyles['booking-detail-summary']}>
          <DetailField label={t('Visit date and time')}>
            <BookingTime value={booking.booking_date} />
            {booking.start_time && booking.end_time && (
              <small><bdi dir="ltr">{booking.start_time} &ndash; {booking.end_time}</bdi> · {t('Jordan time')}</small>
            )}
          </DetailField>
          <DetailField label={t('Original price')}><bdi>{amount(booking.original_price)}</bdi></DetailField>
          {Number(booking.rapid_fee) > 0 && <DetailField label={t('Quick repair fee')}><bdi>{amount(booking.rapid_fee)}</bdi></DetailField>}
        </dl>
      </header>
      <div className={bookingsStyles['booking-detail-grid']}>
        <section className={`${adminStyles['dashboard-panel']} ${bookingsStyles['booking-detail-visit']}`} data-dashboard-panel="" aria-labelledby="booking-participants-title">
          <BookingSectionTitle icon="users" id="booking-participants-title">{t('Participants')}</BookingSectionTitle>
          <dl className={`${bookingsStyles['booking-detail-fields']} ${bookingsStyles['booking-people']}`}>
            <DetailField label={t('Customer')}>
              <bdi>{booking.customer_name || '-'}</bdi>
              {booking.customer_email && <small><bdi>{booking.customer_email}</bdi></small>}
            </DetailField>
            <DetailField label={t('Technician')}>
              <bdi>{booking.technician_name || '-'}</bdi>
              {booking.technician_email && <small><bdi>{booking.technician_email}</bdi></small>}
            </DetailField>
          </dl>
          {(booking.visit_area || booking.location) && <div className={bookingsStyles['booking-visit-location']}>
            <h3><AdminIcon name="pin" size={18} />{t('Visit location')}</h3>
            {booking.visit_area && <p dir="auto">{booking.visit_area}</p>}
            <BookingLocation location={booking.location} />
          </div>}
        </section>
        <BookingFinances booking={booking} />
        <section className={`${adminStyles['dashboard-panel']} ${bookingsStyles['booking-detail-history']}`} data-dashboard-panel="" aria-labelledby="booking-timeline-title">
          <BookingSectionTitle icon="refunds" id="booking-timeline-title">{t('Timeline')}</BookingSectionTitle>
          {booking.timeline.length > 0 ? (
            <ol className={bookingsStyles['booking-timeline']}>
              {booking.timeline.map(({ event, at }) => (
                <li key={event}>
                  <strong>{t(eventLabels[event] ?? event)}</strong>
                  <small><BookingTime value={at} /></small>
                </li>
              ))}
            </ol>
          ) : <p>{t('No events recorded.')}</p>}
          {(booking.cancelled_by || booking.cancellation_penalty != null) && <dl className={bookingsStyles['booking-detail-fields']}>
            {booking.cancelled_by && <DetailField label={t('Cancelled by')}><bdi>{booking.cancelled_by}</bdi></DetailField>}
            {booking.cancellation_penalty != null && (
              <DetailField label={t('Cancellation penalty')}>{amount(booking.cancellation_penalty)}</DetailField>
            )}
          </dl>}
        </section>
      </div>
    </div>
  )
}
