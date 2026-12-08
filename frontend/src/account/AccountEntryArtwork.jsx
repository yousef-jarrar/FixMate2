import useSiteLanguage from '../shared/useSiteLanguage'
import staticImage from '../shared/staticImage'
import { BrandLockup } from '../shared/Brand'

export default function AccountEntryArtwork() {
  const { t } = useSiteLanguage()
  return (
    <aside className="account-entry-art">
      <img src={staticImage('/fixmate/hero-amman.webp')} alt="" />
      <div>
        <strong><BrandLockup size={58} /></strong>
        <p>{t('Home maintenance in Jordan')}</p>
      </div>
    </aside>
  )
}
