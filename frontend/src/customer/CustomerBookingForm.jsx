import BookingNotice from '../shared/BookingNotice'
import useSiteLanguage from '../shared/useSiteLanguage'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAdminQuery from '../admin/useAdminQuery'
import { api } from '../api'
import useAuth from '../useAuth'
import CustomerQueryState from './CustomerQueryState'
import LocationButton from '../shared/LocationButton'
import LocationMap from '../shared/LocationMap'

const appointmentKey = ({ availability_id, start_time }) => `${availability_id}:${start_time}`

export default function CustomerBookingForm({ endpoint, offer, firstDate, lastDate, updating, refreshOffer }) {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const navigate = useNavigate()
  const [date, setDate] = useState(firstDate)
  const [selectedAppointment, setSelectedAppointment] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [position, setPosition] = useState(null)
  const validDate = date && date >= firstDate && date <= lastDate
  const availability = useAdminQuery(validDate ? endpoint + '/availability?' + new URLSearchParams({ date }) : null, expireSession)
  const slots = availability.data?.data ?? []
  const slot = slots.find(time => appointmentKey(time) === selectedAppointment)
  const canSubmit = Boolean(slot) && !saving && !updating

  function changeDate(event) {
    setDate(event.target.value)
    setSelectedAppointment('')
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (!canSubmit) return

    const form = new FormData(event.currentTarget)
    setSaving(true)
    setError('')
    try {
      await api.get('/sanctum/csrf-cookie')
      await api.post(endpoint + '/bookings', {
        date,
        availability_id: slot.availability_id,
        start_time: slot.start_time,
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
        setSelectedAppointment('')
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
    <section className="dashboard-panel" aria-labelledby="customer-booking-heading">
      <h2 id="customer-booking-heading">{t('Book a visit')}</h2>
      <form className="admin-record-form customer-booking-form" onSubmit={submit} aria-busy={saving}>
        <BookingNotice><p>{t('Pay the deposit after approval and track the booking from your account.')}</p></BookingNotice>
        <div className="customer-booking-layout">
          <div className="customer-booking-fields">
            <div className="customer-booking-time">
              <div className="admin-record-field">
                <label htmlFor="visit-date">{t('Date')}</label>
                <input id="visit-date" type="date" min={firstDate} max={lastDate} value={date} disabled={saving} required
                  onChange={changeDate} />
              </div>
              <div className="admin-record-field">
                <label htmlFor="visit-time">{t('Time (Amman)')}</label>
                <select id="visit-time" value={slot ? selectedAppointment : ''} required disabled={saving || updating || slots.length === 0}
                  onChange={event => setSelectedAppointment(event.target.value)}>
                  <option value="">{t('Select an appointment')}</option>
                  {slots.map(time => {
                    const key = appointmentKey(time)
                    return <option key={key} value={key}>{time.start_time.slice(0, 5)} – {time.end_time.slice(0, 5)}</option>
                  })}
                </select>
              </div>
              <CustomerQueryState query={availability} loading="Checking available times." error="Could not load available times." />
              {availability.status === 'ready' && slots.length === 0 && <p role="status">{t('No appointments on this date. Choose another day.')}</p>}
            </div>
            <div className="admin-record-field">
              <label htmlFor="visit-area">{t('Neighborhood or area')}</label>
              <input id="visit-area" name="visit_area" maxLength={100} disabled={saving} required />
            </div>
            <div className="admin-record-field">
              <label htmlFor="visit-notes">{t('Visit notes (optional)')}</label>
              <textarea id="visit-notes" name="visit_notes" rows={3} maxLength={255} disabled={saving} />
            </div>
          </div>
          <BookingLocation position={position} onChange={setPosition} disabled={saving} />
        </div>
        {error && <p className="customer-booking-error" role="alert">{t(error)}</p>}
        <button type="submit" className="customer-action" disabled={!canSubmit}>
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
    <details className="customer-booking-map" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>{t(position ? 'Visit location pinned' : 'Pin visit location (optional)')}</summary>
      {open && <div className="customer-booking-map-body">
        <LocationMap position={position} onPick={disabled ? undefined : onChange} />
        <div className="customer-booking-map-actions">
          <LocationButton onLocate={onChange} disabled={disabled} />
          {position && <button className="site-text-link" type="button" disabled={disabled} onClick={() => onChange(null)}>
            {t('Remove pin')}
          </button>}
        </div>
      </div>}
    </details>
  )
}
