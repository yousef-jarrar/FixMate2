import BookingNotice from '../shared/BookingNotice'
import useSiteLanguage from '../shared/useSiteLanguage'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAdminQuery from '../admin/useAdminQuery'
import { bookingUrls, requestBooking } from '../api/bookings'
import useAuth from '../useAuth'
import CustomerQueryState from './CustomerQueryState'
import LocationButton from '../shared/LocationButton'
import LocationMap from '../shared/LocationMap'
import adminStyles from '../admin/admin.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import customerStyles from './customer.module.css'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'
import vendorAvailabilityStyles from '../vendor/vendor-availability.module.css'

export default function CustomerBookingForm({ offer, firstDate, lastDate, nextAvailableDate, updating, refreshOffer }) {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const navigate = useNavigate()
  const [date, setDate] = useState(nextAvailableDate ?? firstDate)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [position, setPosition] = useState(null)
  const validDate = date && date >= firstDate && date <= lastDate
  const availability = useAdminQuery(validDate ? bookingUrls.availability(offer.id, date) : null, expireSession)
  const hasAppointment = availability.status === 'ready' && availability.data.data.length > 0
  const canSubmit = hasAppointment && !saving && !updating

  function changeDate(event) {
    setDate(event.target.value)
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (!canSubmit) return

    const form = new FormData(event.currentTarget)
    setSaving(true)
    setError('')
    try {
      await requestBooking(offer.id, {
        date,
        quoted_price: offer.price,
        quoted_duration: offer.duration_minutes,
        visit_area: form.get('visit_area'),
        visit_notes: form.get('visit_notes'),
        visit_latitude: position?.[0],
        visit_longitude: position?.[1],
      })
      navigate('/profile/bookings', { replace: true, state: { booked: true } })
    } catch (failure) {
      const { status, data } = failure.response ?? {}
      if (status === 401 || status === 419) expireSession()
      else if (status === 409 || status === 404) {
        setError(data?.message || 'This appointment is no longer available.')
        refreshOffer()
        availability.retry()
      } else if (status === 422) setError(Object.values(data?.errors ?? {}).flat()[0] || 'Check your booking details.')
      else if (status === 429) setError('Too many attempts. Please try again in a minute.')
      else setError('Could not send your booking request. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={adminStyles['dashboard-panel']} data-dashboard-panel="" aria-labelledby="customer-booking-heading">
      <h2 id="customer-booking-heading">{t('Book a visit')}</h2>
      <form className={`${recordsStyles['admin-record-form']} ${vendorAvailabilityStyles['admin-record-form']} ${customerStyles['customer-booking-form']}`} onSubmit={submit} aria-busy={saving}>
        <BookingNotice>
          <p>{t('Book a scheduled visit at least 3 hours in advance. For a visit within an hour, choose Quick repair.')}</p>
          <p>{t('Choose a visit day. We’ll assign the first available appointment on that day and show it in My bookings.')}</p>
          <p>{t('Pay the deposit after approval and track the booking from your account.')}</p>
        </BookingNotice>
        <div className={customerStyles['customer-booking-layout']}>
          <div className={customerStyles['customer-booking-fields']}>
            <div className={customerStyles['customer-booking-day']}>
              <div className={recordsStyles['admin-record-field']} data-admin-record-field="">
                <label htmlFor="visit-date">{t('Visit day')}</label>
                <input id="visit-date" type="date" min={firstDate} max={lastDate} value={date} disabled={saving} required
                  onChange={changeDate} />
              </div>
              <CustomerQueryState query={availability} loading="Checking available times." error="Could not load available times." />
              {availability.status === 'ready' && !hasAppointment && <p role="status">{t('No appointments on this date. Choose another day.')}</p>}
            </div>
            <div className={recordsStyles['admin-record-field']} data-admin-record-field="">
              <label htmlFor="visit-area">{t('Neighborhood or area')}</label>
              <input id="visit-area" name="visit_area" maxLength={100} disabled={saving} required />
            </div>
            <div className={recordsStyles['admin-record-field']} data-admin-record-field="">
              <label htmlFor="visit-notes">{t('Visit notes (optional)')}</label>
              <textarea id="visit-notes" name="visit_notes" rows={3} maxLength={255} disabled={saving} />
            </div>
          </div>
          <BookingLocation position={position} onChange={setPosition} disabled={saving} />
        </div>
        {error && <p className={customerStyles['customer-booking-error']} role="alert">{t(error)}</p>}
        <button type="submit" className={customerStyles['customer-action']} data-customer-action="" disabled={!canSubmit}>
          {saving ? t('Sending request…') : t('Request booking')}
        </button>
      </form>
    </section>
  )
}

function BookingLocation({ position, onChange, disabled }) {
  const { t } = useSiteLanguage()
  const [open, setOpen] = useState(false)

  return (
    <details className={customerStyles['customer-booking-map']} onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>{t(position ? 'Visit location pinned' : 'Pin visit location (optional)')}</summary>
      {open && <div className={customerStyles['customer-booking-map-body']}>
        <LocationMap position={position} onPick={disabled ? undefined : onChange} />
        <div className={customerStyles['customer-booking-map-actions']}>
          <LocationButton onLocate={onChange} disabled={disabled} />
          {position && <button className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} type="button" disabled={disabled} onClick={() => onChange(null)}>
            {t('Remove pin')}
          </button>}
        </div>
      </div>}
    </details>
  )
}
