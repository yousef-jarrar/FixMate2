import useSiteLanguage from '../shared/useSiteLanguage'
import { useState } from 'react'
import { api } from '../api'
import AdminIcon from '../admin/shared/AdminIcon'
import useAuth from '../useAuth'

export default function CustomerFavoriteButton({ offerId, initialSaved, compact = false, onSavedChange }) {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const [saved, setSaved] = useState(initialSaved)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const label = t(saved ? 'Remove from favorites' : 'Save to favorites')

  async function toggle() {
    setBusy(true)
    setError('')
    try {
      await api.get('/sanctum/csrf-cookie')
      await api.put('/api/customer/favorites/' + offerId, { saved: !saved })
      setSaved(!saved)
      onSavedChange?.(!saved)
    } catch (failure) {
      if ([401, 419].includes(failure.response?.status)) expireSession()
      else setError('Could not update favorites.')
    } finally {
      setBusy(false)
    }
  }

  return <>
    <button className={compact ? 'site-favorite-toggle' : 'customer-action'} type="button" aria-pressed={saved} aria-label={label} title={label} disabled={busy} onClick={toggle}>
      <AdminIcon name="heart" size={17} />{!compact && label}
    </button>
    {error && <p role="alert">{t(error)}</p>}
  </>
}
