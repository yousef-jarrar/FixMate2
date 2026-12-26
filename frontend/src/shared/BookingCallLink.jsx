import { useState } from 'react'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from './useSiteLanguage'
import styles from './booking-actions.module.css'

export default function BookingCallLink({ phone, label }) {
  const { t } = useSiteLanguage()
  const [feedback, setFeedback] = useState('')
  if (!phone) return null
  if (!/^\+?[0-9]{7,15}$/.test(phone) || /^\+?([0-9])\1+$/.test(phone)) {
    return <small className={styles['booking-phone-feedback']}>{t('No valid phone number is available.')}</small>
  }

  async function copyPhone() {
    try {
      await navigator.clipboard.writeText(phone)
      setFeedback('Phone number copied.')
    } catch {
      setFeedback('Select the number to copy it manually.')
    }
  }

  return <details className={styles['booking-contact']} onToggle={event => { if (!event.currentTarget.open) setFeedback('') }}>
    <summary className={styles['booking-call']}>
      <AdminIcon name="phone" size={17} />
      {label}
    </summary>
    <div className={styles['booking-contact-details']}>
      <bdi dir="ltr" className={styles['booking-phone-number']}>{phone}</bdi>
      <div className={styles['booking-contact-actions']}>
        <a href={'tel:' + phone}>{t('Call now')}</a>
        <button type="button" onClick={copyPhone}>{t('Copy number')}</button>
      </div>
      {feedback && <small className={styles['booking-phone-feedback']} role="status">{t(feedback)}</small>}
    </div>
  </details>
}
