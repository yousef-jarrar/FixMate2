import { useEffect, useRef, useState } from 'react'
import { searchRepairLocation } from '../api/bookings'
import useSiteLanguage from '../shared/useSiteLanguage'
import AdminIcon from '../admin/shared/AdminIcon'
import styles from './quick-repair.module.css'

export default function QuickRepairAddressSearch({ area, busy, onPick }) {
  const { t } = useSiteLanguage()
  const [street, setStreet] = useState('')
  const [matches, setMatches] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const request = useRef(null)

  useEffect(() => () => request.current?.abort(), [])

  async function search(event) {
    event.preventDefault()
    if (!area || street.trim().length < 2 || loading || busy) return
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    setError(false)
    setMatches(null)
    try {
      setMatches(await searchRepairLocation(area, street.trim(), controller.signal))
    } catch {
      if (!controller.signal.aborted) setError(true)
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  return <div className={styles['quick-address']}>
    <div className={styles['quick-address-form']} role="search">
      <label>
        {t('Street name')}
        <input type="search" value={street} onKeyDown={event => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) search(event)
        }} onChange={event => { setStreet(event.target.value); setMatches(null); setError(false) }}
          placeholder={t(area ? 'Enter a street in this area' : 'Choose your area first')} minLength={2} maxLength={120}
          disabled={!area || busy || loading} dir="auto" />
      </label>
      <button type="button" onClick={search} disabled={!area || busy || loading || street.trim().length < 2}>
        <AdminIcon name="search" size={17} />{t(loading ? 'Searching…' : 'Search')}
      </button>
    </div>
    {error && <p role="status">{t('Address search is unavailable. You can still pin the location on the map.')}</p>}
    {matches?.length === 0 && <p role="status">{t('No matching streets found. Try another spelling or pin the location on the map.')}</p>}
    {matches?.length > 0 && <ul aria-label={t('Matching streets')}>
      {matches.map(({ label, point }) => <li key={label}><button type="button" dir="auto" disabled={busy} onClick={() => {
        onPick(point, label)
        setStreet(label)
        setMatches(null)
      }}><AdminIcon name="pin" size={16} />{label}</button></li>)}
    </ul>}
  </div>
}
