import useSiteLanguage from '../shared/useSiteLanguage'
import useRatingScore from '../shared/useRatingScore'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { changeBooking } from '../api/bookings'
import useAuth from '../useAuth'
import AdminIconAction from '../admin/shared/AdminIconAction'
import { confirmCancellation } from '../shared/bookingDialogs'
import recordsStyles from '../admin/shared/records.module.css'
import customerBookingsStyles from './customer-bookings.module.css'
import customerStyles from './customer.module.css'
import bookingActionsStyles from '../shared/booking-actions.module.css'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'
import vendorAvailabilityStyles from '../vendor/vendor-availability.module.css'

export default function CustomerBookingActions({ booking, onChanged, fromNotification = false }) {
  const { t, language } = useSiteLanguage()
  const ratingScore = useRatingScore()
  const { expireSession } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reviewing, setReviewing] = useState(false)
  const [requestingRefund, setRequestingRefund] = useState(false)
  const canPay = booking.can_pay
  const canComplete = !fromNotification && booking.can_confirm
  const deadline = booking.payment_deadline && new Intl.DateTimeFormat(language === 'ar' ? 'ar-JO' : 'en-JO', {
    timeZone: 'Asia/Amman', dateStyle: 'short', timeStyle: 'short',
  }).format(new Date(booking.payment_deadline))

  async function act(action, data) {
    setBusy(true)
    setError('')
    try {
      await changeBooking(booking.id, action, data)
      if (action === 'refund') setRequestingRefund(false)
      onChanged()
    } catch (failure) {
      if ([401, 419].includes(failure.response?.status)) expireSession()
      else {
        setError(failure.response?.data?.errors?.reason?.[0] || failure.response?.data?.message || 'Could not update this booking.')
        if (failure.response?.status === 409) onChanged()
      }
    } finally {
      setBusy(false)
    }
  }

  function submitReview(event) {
    event.preventDefault()
    act('review', Object.fromEntries(new FormData(event.currentTarget)))
  }

  return <div className={`${customerBookingsStyles['booking-actions']} ${bookingActionsStyles['booking-actions']}`}>
    {booking.can_continue_request && <Link className={customerStyles['customer-action']} data-customer-action="" to={'/profile/bookings/' + booking.id + '/replacement'}>
      {t('Continue my request')}
    </Link>}
    {fromNotification && ['confirmed', 'paid'].includes(booking.status) && <small>{t('Demo deposit paid. The booking is confirmed.')}</small>}
    {fromNotification && booking.status === 'cancelled' && <small>{t('Booking cancelled')}</small>}
    {booking.awaiting_deposit && <>
      <strong>{t('Pay the deposit to confirm the booking.')}</strong>
      {deadline && <small>{t('Pay by')} <bdi>{deadline}</bdi> {t('Amman time')}</small>}
      {canPay ? <div className={bookingActionsStyles['booking-icon-row']}>
        <AdminIconAction icon="payments" label={t('Pay deposit by card')} className={bookingActionsStyles['booking-pay-icon']} to={'/profile/bookings/' + booking.id + '/pay'} />
        <strong><bdi>{booking.deposit_amount} {t('JOD')}</bdi></strong>
      </div>
        : <small>{t(booking.deposit_amount === null ? 'The admin has not set the deposit percentage yet.' : 'Deposit payment is unavailable. Contact support.')}</small>}
    </>}
    {booking.status === 'expired' && <small>{t(deadline ? 'The deposit payment window ended.' : 'The booking request expired.')}</small>}
    {canComplete && <div className={bookingActionsStyles['booking-icon-row']}>
      <AdminIconAction icon="check" label={t('Confirm visit')} disabled={busy} onClick={() => act('complete')} />
      <small>{t('Confirm visit')}</small>
    </div>}
    {!fromNotification && booking.customer_completed && !booking.technician_completed && <small>{t('Waiting for technician completion confirmation.')}</small>}
    {booking.can_pay_balance && <div className={bookingActionsStyles['booking-icon-row']}>
      <AdminIconAction icon="payments" label={t('Pay remaining balance')} className={bookingActionsStyles['booking-pay-icon']}
        to={'/profile/bookings/' + booking.id + '/pay?phase=balance'} />
      <small>{t('Pay the remaining balance')} <bdi>{booking.balance_due} {t('JOD')}</bdi></small>
    </div>}
    {!fromNotification && booking.can_request_refund && (requestingRefund
      ? <form className={`${recordsStyles['admin-record-form']} ${vendorAvailabilityStyles['admin-record-form']}`} onSubmit={event => {
        event.preventDefault()
        act('refund', { reason: new FormData(event.currentTarget).get('reason') })
      }}>
        <label className={recordsStyles['admin-record-field']} data-admin-record-field="">
          {t('Reason for requesting a refund')}
          <textarea name="reason" required maxLength={1000} rows={3} />
        </label>
        <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
          <button className={customerStyles['customer-action']} data-customer-action="" disabled={busy}>{t('Send refund request')}</button>
          <button className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} type="button" disabled={busy} onClick={() => setRequestingRefund(false)}>{t('Cancel')}</button>
        </div>
      </form>
      : <AdminIconAction icon="refunds" label={t('Request a refund')} showLabel disabled={busy} onClick={() => setRequestingRefund(true)} />)}
    {!fromNotification && booking.status === 'objection_pending' && <small>{t('Your refund request is awaiting review.')}</small>}
    {booking.payment_status && <AdminIconAction icon="applications" label={t('View invoice')} to={'/profile/bookings/' + booking.id + '/invoice'} />}
    {booking.balance_paid_at && <small>{t('Remaining balance paid')} · <bdi>{booking.balance_paid_amount} {t('JOD')}</bdi></small>}
    {booking.can_cancel && <AdminIconAction className={bookingActionsStyles['booking-cancel']} icon="cancellations" label={t('Cancel booking')} danger disabled={busy} onClick={async () => {
      const message = booking.refunds_deposit_on_cancel === null ? 'Cancel this booking?'
        : booking.refunds_deposit_on_cancel ? 'Cancel this booking and receive the full demo deposit back?'
          : 'Cancel this booking? Your paid demo deposit will be retained.'
      if (await confirmCancellation(t, message)) act('cancel')
    }} />}
    {booking.payment_status === 'refunded' && <small>{t('Demo refund')} · <bdi>{booking.refund_amount} {t('JOD')}</bdi></small>}
    {booking.status === 'cancelled' && Number(booking.retained_deposit) > 0
      && <small>{t('Demo deposit retained')} · <bdi>{booking.retained_deposit} {t('JOD')}</bdi></small>}
    {!fromNotification && booking.customer_rating != null && <small>
      {t('Your rating')} <bdi dir="ltr">{ratingScore(booking.customer_rating)}</bdi>
    </small>}
    {!fromNotification && booking.status === 'completed' && !booking.reviewed && (
      reviewing ? <form className={`${recordsStyles['admin-record-form']} ${vendorAvailabilityStyles['admin-record-form']}`} onSubmit={submitReview}>
        <label className={recordsStyles['admin-record-field']} data-admin-record-field="">{t('Rating')} <select name="rating" required defaultValue="">
          <option value="" disabled>{t('Choose')}</option>{[5, 4, 3, 2, 1].map(value =>
            <option key={value} value={value} dir="ltr">{ratingScore(value)}</option>)}
        </select></label>
        <label className={recordsStyles['admin-record-field']} data-admin-record-field="">{t('Comment')}<textarea name="comment" rows={2} maxLength={1000} /></label>
        <button className={customerStyles['customer-action']} data-customer-action="" disabled={busy}>{t('Submit review')}</button>
      </form> : <AdminIconAction icon="reviews" label={t('Leave a review')} onClick={() => setReviewing(true)} />
    )}
    {error && <p role="alert">{t(error)}</p>}
  </div>
}
