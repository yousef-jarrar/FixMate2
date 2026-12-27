import { useState } from 'react'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'
import styles from './diagnosis.module.css'

const benefits = [['search', 'Initial assessment'], ['wallet', 'Estimated cost'], ['pin', 'Nearby technicians']]

export default function DiagnosisPanel({ photo, children }) {
  const { t } = useSiteLanguage()
  const [paused, setPaused] = useState(false)
  return <div className={styles.studio}>
    <header>
      <strong><AdminIcon name="sparkles" size={21} />{t('Smart diagnosis')}</strong>
      <h2>{t('Not sure what’s wrong?')}</h2>
      <p>{t('Upload a photo or describe the problem to find the right technician.')}</p>
    </header>
    <div className={styles.visual} data-paused={paused}>
      {photo ? <img src={photo} alt={t('Attached photo preview')} /> :
        <div className={styles.slides} aria-hidden="true"><i /><i /><i /></div>}
      <div className={styles.frame} aria-hidden="true"><span /></div>
      <button type="button" aria-label={t(paused ? 'Play animation' : 'Pause animation')} onClick={() => setPaused(!paused)}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d={paused ? 'M4 2 L14 8 L4 14Z' : 'M3 2h3v12H3zM10 2h3v12h-3z'} />
        </svg>
      </button>
    </div>
    <div className={styles.controls}>{children}</div>
    <ul>{benefits.map(([icon, label]) => <li key={label}><AdminIcon name={icon} size={21} />{t(label)}</li>)}</ul>
  </div>
}
