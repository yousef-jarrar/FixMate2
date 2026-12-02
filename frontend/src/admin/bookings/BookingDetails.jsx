import { Link } from 'react-router-dom'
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
  const { payment, refund, cancellation, objection_deadline: deadline } = booking

  return (
    <section className="dashboard-panel" aria-labelledby="booking-finances-title">
      <h2 id="booking-finances-title">Payment and refund</h2>
      <dl className="booking-detail-fields">
        <DetailField label="Payment status">{payment ? label(payment.status) : 'No payment recorded'}</DetailField>
        {payment && (
          <>
            <DetailField label="Payment ID">#{payment.id}</DetailField>
            <DetailField label="Payment amount">{amount(payment.amount)}</DetailField>
            {payment.paid_at && <DetailField label="Paid at"><BookingTime value={payment.paid_at} /></DetailField>}
          </>
        )}
        <DetailField label="Refund status">{refund ? label(refund.status) : 'No refund request'}</DetailField>
        {refund && (
          <DetailField label="Refund reason">
            <span dir="auto">{refund.reason || '-'}</span>{' '}
            <Link to={`/admin/admin-refunds?search=${booking.id}`}>View refunds</Link>
          </DetailField>
        )}
        {refund?.refund_amount != null && (
          <DetailField label="Refund amount">{amount(refund.refund_amount)}</DetailField>
        )}
        {deadline && <DetailField label="Dispute deadline"><BookingTime value={deadline} /></DetailField>}
        {cancellation && (
          <>
            <DetailField label="Cancellation refund">{amount(cancellation.refund_amount)}</DetailField>
            <DetailField label="Platform share">{amount(cancellation.platform_share)}</DetailField>
            <DetailField label="Technician share">{amount(cancellation.vendor_share)}</DetailField>
          </>
        )}
      </dl>
    </section>
  )
}

export default function BookingDetails({ booking }) {
  return (
    <div className="booking-detail">
      {booking.archived_at && (
        <p className="dashboard-message booking-archived" role="status">
          <strong>Archived</strong> <BookingTime value={booking.archived_at} />
        </p>
      )}
      <dl className="dashboard-panel booking-detail-summary">
        <DetailField label="Status"><span className="bookings-status">{label(booking.status)}</span></DetailField>
        <DetailField label="Visit date and time">
          {booking.booking_date || '-'}
          {booking.start_time && booking.end_time && <small>{booking.start_time} &ndash; {booking.end_time}</small>}
        </DetailField>
        <DetailField label="Original price">{amount(booking.original_price)}</DetailField>
      </dl>
      {booking.service_description && (
        <section className="dashboard-panel" aria-labelledby="booking-description-title">
          <h2 id="booking-description-title">Service description</h2>
          <p className="booking-service-description" dir="auto">{booking.service_description}</p>
        </section>
      )}
      <div className="booking-detail-grid">
        <section className="dashboard-panel" aria-labelledby="booking-participants-title">
          <h2 id="booking-participants-title">Participants</h2>
          <dl className="booking-detail-fields">
            <DetailField label="Customer">
              <bdi>{booking.customer_name || '-'}</bdi>
              {booking.customer_email && <small><bdi>{booking.customer_email}</bdi></small>}
            </DetailField>
            <DetailField label="Technician">
              <bdi>{booking.technician_name || '-'}</bdi>
              {booking.technician_email && <small><bdi>{booking.technician_email}</bdi></small>}
            </DetailField>
          </dl>
        </section>
        <BookingFinances booking={booking} />
      </div>
      <section className="dashboard-panel" aria-labelledby="booking-timeline-title">
        <h2 id="booking-timeline-title">Timeline</h2>
        {booking.timeline.length === 0 && <p>No events recorded.</p>}
        <dl className="booking-detail-fields">
          {booking.timeline.map(({ event, at }) => (
            <DetailField key={event} label={eventLabels[event]}><BookingTime value={at} /></DetailField>
          ))}
          {booking.cancelled_by && <DetailField label="Cancelled by"><bdi>{booking.cancelled_by}</bdi></DetailField>}
          {booking.cancellation_penalty != null && (
            <DetailField label="Cancellation penalty">{amount(booking.cancellation_penalty)}</DetailField>
          )}
        </dl>
      </section>
    </div>
  )
}
