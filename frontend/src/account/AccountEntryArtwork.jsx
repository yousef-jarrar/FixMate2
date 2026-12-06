import useSiteLanguage from '../shared/useSiteLanguage'
import staticImage from '../shared/staticImage'

export default function AccountEntryArtwork() {
  const { t } = useSiteLanguage()
  return (
    <aside className="account-entry-art">
      <img src={staticImage('/fixmate/hero-amman.webp')} alt="" />
      <div>
        <strong>FixMate<span>2</span></strong>
        <p>{t('Home maintenance in Jordan')}</p>
      </div>
    </aside>
  )
}
