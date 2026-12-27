import AdminDialog from '../admin/shared/AdminDialog'
import AdminIconAction from '../admin/shared/AdminIconAction'
import EmptyIllustration from './EmptyIllustration'
import BookingTimeline from './BookingTimeline'
import { useAdminLocale } from '../admin/adminLocale'
import { adminDate, amount, label } from '../admin/shared/adminDisplay'
import AdminIcon from '../admin/shared/AdminIcon'
import bookingsStyles from '../admin/bookings/bookings.module.css'
import recordsStyles from '../admin/shared/records.module.css'

const paymentLabels = {
  awaiting_deposit: 'Deposit due',
  deposit_paid: 'Deposit paid',
  awaiting_balance: 'Balance due',
  paid_in_full: 'Paid in full',
  unrecorded: 'No payment recorded',
}

export default function BookingList({ bookings, details, actions, visit, empty, label: listLabel, approvalAwaitsPayment = false, appointment }) {
  const { t } = useAdminLocale()
  if (bookings.length === 0) return <p className={bookingsStyles['booking-list-empty']}><EmptyIllustration type="booking" />{t(empty)}</p>

  return (
    <ul className={bookingsStyles['booking-card-list']} aria-label={t(listLabel)}>
      {bookings.map(booking => (
        <li className={bookingsStyles['booking-list-card']} key={booking.id}>
          <div className={bookingsStyles['booking-card-title']}>
            <div>
              <span className={bookingsStyles['booking-card-reference']}><AdminIcon name="bookings" size={16} />{t('Booking #{id}', { id: booking.id })}</span>
              <h3 dir="auto">{booking.service_name}</h3>
            </div>
            <bdi className={bookingsStyles['booking-card-price']}>{amount(booking.original_price)}</bdi>
          </div>
          <dl className={bookingsStyles['booking-card-statuses']}>
            <div>
              <dt>{t('Booking status')}</dt>
              <dd><span className={recordsStyles['admin-status']} data-admin-status="" data-status={booking.status}>{t(
                approvalAwaitsPayment && booking.status === 'approved' ? 'Awaiting payment' : label(booking.status)
              )}</span></dd>
            </div>
            <div>
              <dt>{t('Payment status')}</dt>
              <dd><span className={recordsStyles['admin-status']} data-admin-status="" data-payment={booking.payment_status}>{t(
                paymentLabels[booking.payment_status] ?? (booking.payment_status ? label(booking.payment_status) : 'No payment recorded')
              )}</span>
              {booking.balance_due != null && <small><bdi>{amount(booking.balance_due)}</bdi></small>}</dd>
            </div>
          </dl>
          <dl className={bookingsStyles['booking-card-details']}>
            <div>
              <dt>{t('Visit date and time')}</dt>
              <dd>{appointment ? appointment(booking) : <><bdi>{adminDate(booking.booking_date)}</bdi>
                {booking.start_time && booking.end_time && <small><bdi dir="ltr">{booking.start_time.slice(0, 5)} – {booking.end_time.slice(0, 5)}</bdi> · {t('Jordan time')}</small>}</>}
              </dd>
            </div>
            <div><dt>{t('Customer')}</dt><dd><bdi>{booking.customer_name || '–'}</bdi></dd></div>
            {details?.(booking)}
          </dl>
          <BookingTimeline booking={booking} />
          <div className={bookingsStyles['booking-card-actions']}>
            <AdminDialog showLabel label={t('Booking details')} title={t('Booking #{id}', { id: booking.id })}>
              {close => <>
                <AdminIconAction icon="close" label="Close details" onClick={close} showLabel />
                <h3 dir="auto">{booking.service_name}</h3>
                <BookingTimeline booking={booking} />
                <dl className={bookingsStyles['drawer-facts']}>
                  <div><dt>{t('Customer')}</dt><dd><bdi>{booking.customer_name || '–'}</bdi></dd></div>
                  <div><dt>{t('Visit date and time')}</dt><dd>{appointment ? appointment(booking) : <bdi>{adminDate(booking.booking_date)} · {booking.start_time?.slice(0,5)} – {booking.end_time?.slice(0,5)}</bdi>}</dd></div>
                  {details?.(booking)}
                </dl>
                {visit?.(booking)}
              </>}
            </AdminDialog>
            {actions(booking)}
          </div>
        </li>
      ))}
    </ul>
  )
}
