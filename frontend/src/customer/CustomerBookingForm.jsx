import useSiteLanguage from '../shared/useSiteLanguage'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAdminQuery from '../admin/useAdminQuery'
import { api } from '../api'
import useAuth from '../useAuth'
import CustomerQueryState from './CustomerQueryState'
import LocationButton from '../shared/LocationButton'
import LocationMap from '../shared/LocationMap'

export default function CustomerBookingForm({ endpoint, offer, firstDate, lastDate, updating, refreshOffer }) {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const navigate = useNavigate()
  const [date, setDate] = useState(firstDate)
  const [selected, setSelected] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [position, setPosition] = useState(null)
  const [mapOpen, setMapOpen] = useState(false)
  const validDate = date && date >= firstDate && date <= lastDate
  const availability = useAdminQuery(validDate ? endpoint + '/availability?' + new URLSearchParams({ date }) : null, expireSession)
  const slots = availability.data?.data ?? []
  const slot = slots.find(time => `${time.availability_id}:${time.start_time}` === selected)

  async function submit(event) {
    event.preventDefault()
    if (!slot || saving || updating) return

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
        setSelected('')
        setError(data.message || 'This appointment is no longer available.')
        refreshOffer()
        availability.retry()
      } else if (status === 422) setError(Object.values(data.errors ?? {}).flat()[0] || 'Check your booking details.')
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
        <div className="customer-booking-layout">
          <div className="customer-booking-fields">
            <div className="customer-booking-time">
              <div className="admin-record-field">
                <label htmlFor="visit-date">{t('Date')}</label>
                <input id="visit-date" type="date" min={firstDate} max={lastDate} value={date} disabled={saving} required
                  onChange={event => { setDate(event.target.value); setSelected(''); setError('') }} />
              </div>
              <div className="admin-record-field">
                <label htmlFor="visit-time">{t('Time (Amman)')}</label>
                <select id="visit-time" value={slot ? selected : ''} required disabled={saving || updating || slots.length === 0}
                  onChange={event => setSelected(event.target.value)}>
                  <option value="">{t('Select an appointment')}</option>
                  {slots.map(time => (
                    <option key={time.availability_id + ':' + time.start_time} value={time.availability_id + ':' + time.start_time}>
                      {time.start_time.slice(0, 5)} – {time.end_time.slice(0, 5)}
                    </option>
                  ))}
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
          <details className="customer-booking-map" onToggle={event => setMapOpen(event.currentTarget.open)}>
            <summary>{t(position ? 'Visit location pinned' : 'Pin visit location (optional)')}</summary>
            {mapOpen && <div className="customer-booking-map-body">
              <LocationMap position={position} onPick={saving ? undefined : setPosition} />
              <div className="customer-booking-map-actions">
                <LocationButton onLocate={setPosition} disabled={saving} />
                {position && <button className="site-text-link" type="button" disabled={saving} onClick={() => setPosition(null)}>
                  {t('Remove pin')}
                </button>}
              </div>
            </div>}
          </details>
        </div>
        {error && <p className="customer-booking-error" role="alert">{t(error)}</p>}
        <button type="submit" className="customer-action" disabled={saving || updating || !slot}>
          {saving ? t('Sending request…') : t('Request booking')}
        </button>
      </form>
    </section>
  )
}
