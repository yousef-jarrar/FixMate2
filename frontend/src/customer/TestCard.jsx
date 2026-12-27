import { useState } from 'react'
import useSiteLanguage from '../shared/useSiteLanguage'
import styles from './test-card.module.css'

export default function TestCard({ busy }) {
  const { t, language } = useSiteLanguage()
  const name = t('Tekram test card')
  const [back, setBack] = useState(false)
  const ar = language === 'ar'
  return <>
    <div className={styles.scene} aria-hidden="true" dir="ltr">
      <div className={styles.card} data-back={back}>
        <div className={styles.front}>
          <header><strong>TEKRAM</strong><span>{ar ? 'بطاقة تجريبية' : 'Test card'}</span></header>
          <i />
          <b>•••• &nbsp;•••• &nbsp;•••• &nbsp;4242</b>
          <span dir="auto">{name || '—'}</span>
        </div>
        <div className={styles.back}><span>CVV · 123</span>{ar ? 'للمحاكاة فقط' : 'Simulation only'}</div>
      </div>
    </div>
    <button className={styles.flip} type="button" disabled={busy} aria-pressed={back} onClick={() => setBack(!back)}>
      {back ? (ar ? 'عرض وجه البطاقة' : 'Show card front') : (ar ? 'عرض رمز CVV التجريبي' : 'Show test CVV')}
    </button>
  </>
}
