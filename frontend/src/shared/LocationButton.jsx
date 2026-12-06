import useSiteLanguage from '../shared/useSiteLanguage'
import { useState } from 'react'
import AdminIconAction from '../admin/shared/AdminIconAction'

export default function LocationButton({ onLocate, iconOnly = false, hasMap = true, disabled = false }) {
  const { t } = useSiteLanguage()
  const [error, setError] = useState('')
  const [waiting, setWaiting] = useState(false)
  function locate() {
    setError('')
    if (!navigator.geolocation) {
      setError(hasMap ? 'Location is unavailable. Select a point on the map.' : 'Location is unavailable. Continue with your city and area.')
      return
    }
    setWaiting(true)
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setWaiting(false)
      onLocate([coords.latitude, coords.longitude])
    }, () => {
      setWaiting(false)
      setError(hasMap ? 'Could not get your location. Select a point on the map.' : 'Could not get your location. Continue with your city and area.')
    }, { timeout: 10000, maximumAge: 60000 })
  }

  return <div>
    {iconOnly ? <AdminIconAction icon="categories" label={waiting ? 'Getting location…' : 'Use my location'} disabled={disabled || waiting} onClick={locate} />
      : <button type="button" disabled={disabled || waiting} onClick={locate}>{waiting ? t('Getting location…') : t('Use my location')}</button>}
    {error && <p role="status">{t(error)}</p>}
  </div>
}
