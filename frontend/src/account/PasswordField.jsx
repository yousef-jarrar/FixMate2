import { useState } from 'react'
import useSiteLanguage from '../shared/useSiteLanguage'
import styles from './account-entry.module.css'

export default function PasswordField({ label, children, ...input }) {
  const [visible, setVisible] = useState(false)
  const { t } = useSiteLanguage()
  const action = t(visible ? 'Hide password' : 'Show password')
  return (
    <div className={styles.secret}>
      <label htmlFor={input.name}>{label}</label>
      <div>
        <input {...input} id={input.name} type={visible ? 'text' : 'password'} />
        <button type="button" aria-label={action} title={action} aria-controls={input.name} onClick={() => setVisible(value => !value)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="M3 3L21 21" />}
          </svg>
        </button>
      </div>
      {children}
    </div>
  )
}
