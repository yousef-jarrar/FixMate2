import { useState } from 'react'
import useSiteLanguage from '../shared/useSiteLanguage'
import styles from './test-card.module.css'
import fields from '../admin/shared/records.module.css'

export default function TestCard({ busy }) {
  const { t, language } = useSiteLanguage()
  const [name, setName] = useState(t('Tekram test card'))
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
    <label className={fields['admin-record-field']} data-admin-record-field="">{t('Name on the test card')}
      <input name="card_name" value={name} onChange={event => setName(event.target.value)} onFocus={() => setBack(false)}
        required maxLength={100} disabled={busy} />
    </label>
    <input type="hidden" name="card_number" value="4242 4242 4242 4242" />
    <button className={styles.flip} type="button" disabled={busy} aria-pressed={back} onClick={() => setBack(!back)}>
      {back ? (ar ? 'عرض وجه البطاقة' : 'Show card front') : (ar ? 'عرض رمز CVV التجريبي' : 'Show test CVV')}
    </button>
  </>
}
