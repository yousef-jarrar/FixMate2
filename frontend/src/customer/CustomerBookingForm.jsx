import BookingNotice from '../shared/BookingNotice'
import useSiteLanguage from '../shared/useSiteLanguage'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAdminQuery from '../admin/useAdminQuery'
import { bookingUrls, requestBooking } from '../api/bookings'
import useAuth from '../useAuth'
import useVisitDraft from './useVisitDraft'
import CustomerQueryState from './CustomerQueryState'
import LocationButton from '../shared/LocationButton'
import LocationMap from '../shared/LocationMap'
import AdminIcon from '../admin/shared/AdminIcon'
import styles from './booking-visit.module.css'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'

export default function CustomerBookingForm({ offer, visit, availableDates = [], firstDate, updating, refreshOffer }) {
  const { t, language } = useSiteLanguage()
  const ar = language === 'ar'
  const weekday = new Intl.DateTimeFormat(language + '-JO', { weekday: 'long', timeZone: 'UTC' })
  const shortDate = new Intl.DateTimeFormat(language + '-JO', { day: 'numeric', month: 'numeric', timeZone: 'UTC' })
  // firstDate comes from Laravel in Amman time. Count seven calendar days including today.
  const weekEnd = Date.parse(firstDate) + 7 * 86400000
  const days = availableDates.filter(day => day >= firstDate && Date.parse(day) < weekEnd)
  const areas = [...new Set(offer.areas)]
  const initialArea = [visit?.neighborhood, visit?.area].find(area => areas.includes(area)) ?? ''
  const { expireSession } = useAuth()
  const navigate = useNavigate()
  const { clearVisit } = useVisitDraft()
  const [chosenDate, setDate] = useState(null)
  const date = days.includes(chosenDate) ? chosenDate : days[0]
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [position, setPosition] = useState(visit?.position ?? null)
  const availability = useAdminQuery(date ? bookingUrls.availability(offer.id, date) : null, expireSession)
  const hasAppointment = availability.status === 'ready' && availability.data.data.length > 0
  const canSubmit = Boolean(date) && hasAppointment && !saving && !updating

  function changeDate(value) {
    setDate(value)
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
      clearVisit()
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
    <section className={styles.panel} aria-labelledby="customer-booking-heading">
      <h2 id="customer-booking-heading">{t('Visit details')}</h2>
      <form className={styles.form} onSubmit={submit} aria-busy={saving}>
        <div className={styles.fields}>
          <div className={styles.dayField}>
            <h3 id="visit-day-label">{t('Visit day')}</h3>
            {days.length ? <>
              <div className={styles.days} role="group" aria-labelledby="visit-day-label">
                {days.map(day => {
                  const value = new Date(day)
                  return <button type="button" key={day} aria-pressed={date === day}
                    disabled={saving || updating} onClick={() => changeDate(day)}>
                    {weekday.format(value)}
                    <time dateTime={day}>{shortDate.format(value)}</time>
                  </button>
                })}
              </div>
              <p className={styles.hint}>{t('Choose a visit day. We’ll assign the first available appointment on that day and show it in My bookings.')}</p>
            </> : <p role="status">{ar ? 'ما في مواعيد متاحة خلال الأيام السبعة القادمة.' : 'No appointments available in the next seven days.'}</p>}
            <div className={styles.availability}>
              <CustomerQueryState query={availability} loading="Checking available times." error="Could not load available times." />
              {availability.status === 'ready' && !hasAppointment && <p role="status">{t('No appointments on this date. Choose another day.')}</p>}
            </div>
          </div>
          <div className={styles.field}>
            <label htmlFor="visit-area">{t('Neighborhood or area')}</label>
            {areas.length ? (
              <select id="visit-area" name="visit_area" defaultValue={initialArea} disabled={saving} required>
                <option value="" disabled>{ar ? 'اختر الحي أو المنطقة' : 'Choose a neighborhood or area'}</option>
                {areas.map(area => <option key={area} value={area}>{area}</option>)}
              </select>
            ) : <input id="visit-area" name="visit_area" defaultValue={visit?.neighborhood || visit?.area || ''} maxLength={100} disabled={saving} required />}
          </div>
          <div className={styles.field}>
            <label htmlFor="visit-notes">{t('Visit notes (optional)')}</label>
            <textarea id="visit-notes" name="visit_notes" rows={3} maxLength={255} disabled={saving} />
          </div>
        </div>
        <BookingLocation position={position} onChange={setPosition} disabled={saving} />
        <div className={styles.footer}>
          <BookingNotice>
            <p>{t('Book a scheduled visit at least 3 hours in advance. For a visit within an hour, choose Quick repair.')}</p>
            <p>{t('Pay the deposit after approval and track the booking from your account.')}</p>
          </BookingNotice>
          {error && <p className={styles.error} role="alert">{t(error)}</p>}
          <button type="submit" className={[siteStyles['site-button'], styles.submit].join(' ')} data-site-button="" disabled={!canSubmit}>
            <AdminIcon name="bookings" size={18} />
            {saving ? t('Sending request…') : t('Request booking')}
          </button>
        </div>
      </form>
    </section>
  )
}

function BookingLocation({ position, onChange, disabled }) {
  const { t } = useSiteLanguage()
  const [open, setOpen] = useState(false)

  return (
    <details className={styles.map} onToggle={event => setOpen(event.currentTarget.open)}>
      <summary><AdminIcon name="pin" size={18} />{t(position ? 'Visit location pinned' : 'Pin visit location (optional)')}</summary>
      {open && <div className={styles.mapBody}>
        <LocationMap position={position} onPick={disabled ? undefined : onChange} />
        <div className={styles.mapActions}>
          <LocationButton onLocate={onChange} disabled={disabled} />
          {position && <button className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} type="button" disabled={disabled} onClick={() => onChange(null)}>
            {t('Remove pin')}
          </button>}
        </div>
      </div>}
    </details>
  )
}
