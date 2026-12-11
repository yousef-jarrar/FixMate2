import useSiteLanguage from '../shared/useSiteLanguage'
import { useState } from 'react'
import { setFavorite } from '../api/favorites'
import AdminIcon from '../admin/shared/AdminIcon'
import useAuth from '../useAuth'
import customerStyles from './customer.module.css'
import siteStyles from '../site/site.module.css'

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
      await setFavorite(offerId, !saved)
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
    <button className={compact ? siteStyles['site-favorite-toggle'] : customerStyles['customer-action']} data-customer-action={compact ? undefined : ''} type="button" aria-pressed={saved} aria-label={label} title={label} disabled={busy} onClick={toggle}>
      <AdminIcon name="heart" size={17} />{!compact && label}
    </button>
    {error && <p role="alert">{t(error)}</p>}
  </>
}
