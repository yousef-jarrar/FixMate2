import { notify } from '../shared/interactions'
import useSiteLanguage from '../shared/useSiteLanguage'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { accountKey, useChangeFavoriteMutation } from '../store/accountApi'
import AdminIcon from '../admin/shared/AdminIcon'
import useAuth from '../useAuth'
import customerStyles from './customer.module.css'
import siteStyles from '../site/site.module.css'

export default function CustomerFavoriteButton({ offerId, initialSaved, compact = false }) {
  const { t, language } = useSiteLanguage()
  const { user, expireSession } = useAuth()
  const account = accountKey(user)
  const saved = useSelector(state => state.favoriteChanges[account]?.[offerId]) ?? initialSaved
  const [changeFavorite, { isLoading: busy }] = useChangeFavoriteMutation({ fixedCacheKey: account + ':' + offerId })
  const [error, setError] = useState('')
  const label = t(saved ? 'Remove from favorites' : 'Save to favorites')

  async function toggle() {
    if (busy || !account) return
    setError('')
    try {
      await changeFavorite({ account, offerId, saved: !saved }).unwrap()
      notify(saved ? (language === 'ar' ? 'تمت الإزالة من المفضلة' : 'Removed from favorites')
        : (language === 'ar' ? 'تم الحفظ في المفضلة' : 'Saved to favorites'))
    } catch (failure) {
      if ([401, 419].includes(failure.status)) expireSession()
      else setError('Could not update favorites.')
    }
  }

  return <>
    <button className={compact ? siteStyles['site-favorite-toggle'] : customerStyles['customer-action']} data-customer-action={compact ? undefined : ''} type="button" aria-pressed={saved} aria-label={label} title={label} disabled={busy} onClick={toggle}>
      <AdminIcon name="heart" size={17} />{!compact && label}
    </button>
    {error && <p role="alert">{t(error)}</p>}
  </>
}
