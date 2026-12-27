import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useRatingScore from '../shared/useRatingScore'
import useSiteLanguage from '../shared/useSiteLanguage'
import TechnicianPhoto from './TechnicianPhoto'
import styles from './technicians.module.css'

function experienceLabel(years, language) {
  if (language !== 'ar') return years === 1 ? '1 year of experience' : years + ' years of experience'
  if (years === 1) return 'سنة خبرة'
  if (years === 2) return 'سنتان خبرة'
  return years.toLocaleString('ar-JO') + (years <= 10 ? ' سنوات خبرة' : ' سنة خبرة')
}

export default function TechnicianCard({ technician, duplicate = false, directory = false }) {
  const { t, direction, language } = useSiteLanguage()
  const ratingScore = useRatingScore()
  const Heading = directory ? 'h2' : 'h3'

  return <Link data-reveal="" className={styles.card} dir={direction} to={'/technicians/' + technician.id}
    tabIndex={duplicate ? -1 : undefined} aria-hidden={duplicate || undefined}>
    <TechnicianPhoto technician={technician} className={styles.portrait} />
    <div className={styles.labels}>
      {technician.approved && <span className={styles.approved}><AdminIcon name="check" size={14} />{language === 'ar' ? 'فني معتمد' : 'Approved'}</span>}
      <span className={styles.score}>
        {technician.rating == null ? t('No reviews yet') : <>
        <span aria-hidden="true">★</span>
        <bdi dir="ltr" aria-label={t('Rating') + ' ' + ratingScore(technician.rating)}>{technician.rating.toLocaleString(language === 'ar' ? 'ar-JO' : 'en-JO', { maximumFractionDigits: 1 })}</bdi>
      </>}
      </span>
    </div>
    <div className={styles.identity}>
      {technician.available_today && <span className={styles.available}>{language === 'ar' ? 'متاح اليوم' : 'Available today'}</span>}
      {technician.trade && <span className={styles.trade}><bdi>{technician.trade}</bdi></span>}
      <Heading><bdi>{technician.name}</bdi></Heading>
      <div className={styles.meta}>
        {technician.location && <span className={styles.place}><AdminIcon name="pin" size={15} /><bdi>{technician.location}</bdi></span>}
        {directory && technician.experience_years > 0 && <span className={styles.place}>
          <AdminIcon name="tool" size={15} />{experienceLabel(technician.experience_years, language)}
        </span>}
      </div>
    </div>
    {technician.work_samples?.length > 0 && <div className={styles.samples} aria-hidden="true">
      {technician.work_samples.map((url, index) => <img key={index} src={url} alt="" loading="lazy" />)}
    </div>}
    <span className={styles.action}>{t('View technician profile')}
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16m-7-7 7 7-7 7" /></svg>
    </span>
  </Link>
}
