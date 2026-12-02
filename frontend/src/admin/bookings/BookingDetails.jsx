import { useAdminLocale } from '../adminLocale'
import AdminIconAction from '../shared/AdminIconAction'
import { amount, label } from '../shared/adminDisplay'

const dateTime = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
})

const eventLabels = {
  created: 'Booking created',
  approved: 'Booking approved',
  customer_completed: 'Customer confirmed completion',
  technician_completed: 'Technician confirmed completion',
  completed: 'Booking completed',
  cancelled: 'Booking cancelled',
}

function BookingTime({ value }) {
  return <time dateTime={value}>{dateTime.format(new Date(value))}</time>
}

function DetailField({ label, children }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>
}

function BookingFinances({ booking }) {
  const { t } = useAdminLocale()
  const { payment, refund, cancellation, objection_deadline: deadline } = booking

  return (
    <section className="dashboard-panel" aria-labelledby="booking-finances-title">
      <h2 id="booking-finances-title">{t('Payment and refund')}</h2>
      <dl className="booking-detail-fields">
        <DetailField label={t('Payment status')}>{payment ? t(label(payment.status)) : t('No payment recorded')}</DetailField>
        {payment && (
          <>
            <DetailField label={t('Payment ID')}>#{payment.id}</DetailField>
            <DetailField label={t('Payment amount')}>{amount(payment.amount)}</DetailField>
            {payment.paid_at && <DetailField label={t('Paid at')}><BookingTime value={payment.paid_at} /></DetailField>}
          </>
        )}
        <DetailField label={t('Refund status')}>{refund ? t(label(refund.status)) : t('No refund request')}</DetailField>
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
    <div className="booking-detail">
      {booking.archived_at && (
        <p className="dashboard-message booking-archived" role="status">
          <strong>{t('Archived')}</strong> <BookingTime value={booking.archived_at} />
        </p>
      )}
      <dl className="dashboard-panel booking-detail-summary">
        <DetailField label={t('Status')}><span className="bookings-status">{t(label(booking.status))}</span></DetailField>
        <DetailField label={t('Visit date and time')}>
          {booking.booking_date || '-'}
          {booking.start_time && booking.end_time && <small>{booking.start_time} &ndash; {booking.end_time}</small>}
        </DetailField>
        <DetailField label={t('Original price')}>{amount(booking.original_price)}</DetailField>
      </dl>
      {booking.service_description && (
        <section className="dashboard-panel" aria-labelledby="booking-description-title">
          <h2 id="booking-description-title">{t('Service description')}</h2>
          <p className="booking-service-description" dir="auto">{booking.service_description}</p>
        </section>
      )}
      <div className="booking-detail-grid">
        <section className="dashboard-panel" aria-labelledby="booking-participants-title">
          <h2 id="booking-participants-title">{t('Participants')}</h2>
          <dl className="booking-detail-fields">
            <DetailField label={t('Customer')}>
              <bdi>{booking.customer_name || '-'}</bdi>
              {booking.customer_email && <small><bdi>{booking.customer_email}</bdi></small>}
            </DetailField>
            <DetailField label={t('Technician')}>
              <bdi>{booking.technician_name || '-'}</bdi>
              {booking.technician_email && <small><bdi>{booking.technician_email}</bdi></small>}
            </DetailField>
          </dl>
        </section>
        <BookingFinances booking={booking} />
      </div>
      <section className="dashboard-panel" aria-labelledby="booking-timeline-title">
        <h2 id="booking-timeline-title">{t('Timeline')}</h2>
        {booking.timeline.length === 0 && <p>{t('No events recorded.')}</p>}
        <dl className="booking-detail-fields">
          {booking.timeline.map(({ event, at }) => (
            <DetailField key={event} label={t(eventLabels[event] ?? event)}><BookingTime value={at} /></DetailField>
          ))}
          {booking.cancelled_by && <DetailField label={t('Cancelled by')}><bdi>{booking.cancelled_by}</bdi></DetailField>}
          {booking.cancellation_penalty != null && (
            <DetailField label={t('Cancellation penalty')}>{amount(booking.cancellation_penalty)}</DetailField>
          )}
        </dl>
      </section>
    </div>
  )
}
