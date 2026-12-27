import useSiteLanguage from '../shared/useSiteLanguage'
import staticImage from '../shared/staticImage'
import styles from './account-entry.module.css'

export default function AccountEntryArtwork({ admin, register }) {
  const { t } = useSiteLanguage()
  const description = admin
    ? 'Manage bookings, technicians and customer requests.'
    : register ? 'Request maintenance or offer your services as a technician.' : 'Book a visit and track your repair in one place.'

  return (
    <aside className={styles['account-entry-art']}>
      <img src={staticImage('/fixmate/hero-amman.webp')} alt="" />
      <div>
        <strong>{t(admin ? 'Operations dashboard' : register ? 'Join Tekram' : 'Home repairs start here.')}</strong>
        <p>{t(description)}</p>
      </div>
    </aside>
  )
}
