import { paymentUrls } from '../../api/payments'
import BookingNotice from '../../shared/BookingNotice'
import { useAdminLocale } from '../adminLocale'
import AdminIconAction from '../shared/AdminIconAction'
import { useState } from 'react'
import useAdminMutation from '../useAdminMutation'
import adminStyles from '../admin.module.css'
import bookingsStyles from './bookings.module.css'
import bookingNoticeStyles from '../../shared/booking-notice.module.css'

function PolicyField({ initial, field, endpoint, title, help, label, savedMessage, failureMessage, min, max, step, onSessionExpired }) {
  const { t } = useAdminLocale()
  const [value, setValue] = useState(initial ?? '')
  const [saved, setSaved] = useState(false)
  const { run, pending, error, clearError } = useAdminMutation(onSessionExpired)

  async function save(event) {
    event.preventDefault()
    setSaved(false)
    const result = await run({
      method: 'put',
      url: paymentUrls.bookingSetting(endpoint),
      data: { [field]: Number(value) },
      failureMessage: t(failureMessage),
      field,
    })
    setSaved(result.ok)
  }

  return (
    <section className={`${adminStyles['dashboard-panel']} ${bookingsStyles['booking-deposit']} ${bookingNoticeStyles['booking-deposit']}`} data-dashboard-panel="" aria-labelledby={field + '-title'}>
      <div>
        <h2 id={field + '-title'}>{t(title)}</h2>
        <BookingNotice id={field + '-help'}><p>{t(help)}</p></BookingNotice>
      </div>
      <form onSubmit={save} aria-busy={pending}>
        <div className={bookingsStyles['bookings-field']}>
          <label htmlFor={field}>{t(label)}</label>
          <input
            id={field}
            type="number"
            min={min}
            max={max}
            step={step}
            required
            value={value}
            disabled={pending}
            aria-describedby={field + '-help'}
            onChange={event => {
              setValue(event.target.value)
              setSaved(false)
              clearError()
            }}
          />
        </div>
        <AdminIconAction icon="save" label={pending ? 'Saving.' : field === 'rapid_fee' ? 'Save quick repair fee' : 'Save deposit'} type="submit" disabled={pending} />
      </form>
      {saved && <p role="status">{t(savedMessage)}</p>}
      {error && <p role="alert" dir="auto">{error}</p>}
    </section>
  )
}

export default function BookingDepositSettings({ percentage, rapidFee, onSessionExpired }) {
  return <div className={bookingsStyles['booking-policy-grid']}>
    <PolicyField initial={percentage} field="deposit_percentage" endpoint="deposit"
      title="Deposit settings" label="Deposit percentage (%)" help="Applies to all open bookings with an unpaid deposit."
      savedMessage="Deposit percentage saved." failureMessage="Could not save the deposit percentage. Try again."
      min="1" max="100" step="1" onSessionExpired={onSessionExpired} />
    <PolicyField initial={rapidFee} field="rapid_fee" endpoint="rapid-fee"
      title="Quick repair fee" label="Fee amount (JOD)" help="Added to new quick repair requests. Enter 0 to disable the fee."
      savedMessage="Quick repair fee saved." failureMessage="Could not save the quick repair fee. Try again."
      min="0" max="99999" step=".01" onSessionExpired={onSessionExpired} />
  </div>
}
