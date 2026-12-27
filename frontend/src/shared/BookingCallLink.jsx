import { useState } from 'react'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from './useSiteLanguage'
import styles from './booking-actions.module.css'

export default function BookingCallLink({ phone, label }) {
  const { t, language } = useSiteLanguage()
  const [feedback, setFeedback] = useState('')
  if (!phone) return null
  if (!/^\+?[0-9]{7,15}$/.test(phone) || /^\+?([0-9])\1+$/.test(phone)) {
    return <small className={styles['booking-phone-feedback']}>{t('No valid phone number is available.')}</small>
  }

  const dialNumber = /^07[789]\d{7}$/.test(phone) ? '+962' + phone.slice(1) : phone

  async function copyPhone() {
    try {
      await navigator.clipboard.writeText(phone)
      setFeedback('Phone number copied.')
    } catch {
      setFeedback('Select the number to copy it manually.')
    }
  }

  return <div className={styles['booking-contact']}>
    <a className={styles['booking-call']} href={'tel:' + dialNumber} onClick={() => setFeedback('dial')}>
      <AdminIcon name="phone" size={17} />
      {label}
    </a>
    {feedback && <div className={styles['booking-contact-actions']}>
      <bdi dir="ltr" className={styles['booking-phone-number']}>{phone}</bdi>
      <button type="button" onClick={copyPhone}>{t('Copy number')}</button>
    </div>}
    {feedback && <small className={styles['booking-phone-feedback']} role="status">
      {feedback === 'dial'
        ? language === 'ar' ? 'إذا ما فتح تطبيق الاتصال، انسخ الرقم واتصل من هاتفك.' : 'If no calling app opens, copy the number and call from your phone.'
        : t(feedback)}
    </small>}
  </div>
}
