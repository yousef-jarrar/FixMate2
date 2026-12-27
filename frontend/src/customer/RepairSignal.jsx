import AdminIcon from '../admin/shared/AdminIcon'
import styles from './repair-signal.module.css'

export function Scanner({ photo }) {
  return <span className={styles.scanner} aria-hidden="true">
    {photo ? <img src={photo} alt="" /> : <AdminIcon name="sparkles" size={32} />}
  </span>
}

export function Radar() {
  return <span className={styles.radar} aria-hidden="true"><AdminIcon name="pin" size={19} /></span>
}
