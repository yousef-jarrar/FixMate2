import { useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'
import styles from './preview.module.css'

export default function OfferPreview({ offer, image, servicePath }) {
  const { language, t } = useSiteLanguage()
  const ar = language === 'ar'
  const dialog = useRef(null)
  const id = useId()
  return <>
    <button type="button" className={styles.preview} aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
      <AdminIcon name="view" size={16} />{ar ? 'معاينة' : 'Quick view'}
    </button>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={id} onClick={event => {
      if (event.target === dialog.current) dialog.current.close()
    }}>
      <div>
        <img src={image} alt="" loading="lazy" />
        <button type="button" className={styles.close} onClick={() => dialog.current.close()} aria-label={t('Close')}><AdminIcon name="close" /></button>
        <section>
          <h2 id={id} dir="auto">{offer.name}</h2>
          <Link to={offer.technician_url}><bdi>{offer.technician}</bdi>{offer.rating != null && ' ★ ' + offer.rating}</Link>
          <p dir="auto">{offer.description}</p>
          {offer.areas?.length > 0 && <p>{offer.areas.join(ar ? '، ' : ', ')}</p>}
          <strong>{offer.price} {t('JOD')} · {offer.duration_minutes} {t('min')}</strong>
          <Link className={styles.details} to={'/services/' + offer.id} state={{ servicePath }}>{t('View offer')}</Link>
        </section>
      </div>
    </dialog>
  </>
}
