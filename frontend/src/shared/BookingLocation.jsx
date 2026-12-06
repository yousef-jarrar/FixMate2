import { useState } from 'react'
import { useAdminLocale } from '../admin/adminLocale'
import LocationMap from './LocationMap'

export default function BookingLocation({ location }) {
  const { t } = useAdminLocale()
  const [open, setOpen] = useState(false)

  if (!location) return <small>{t('No map pin was shared.')}</small>

  const { latitude, longitude } = location
  const coordinates = new URLSearchParams({ mlat: latitude, mlon: longitude })
  return <details className="booking-location" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{t('Show visit location on map')}</summary>
    {open && <>
      <LocationMap position={[latitude, longitude]} />
      <a href={`https://www.openstreetmap.org/?${coordinates}#map=17/${latitude}/${longitude}`}
        target="_blank" rel="noreferrer">{t('Open location')}</a>
    </>}
  </details>
}
