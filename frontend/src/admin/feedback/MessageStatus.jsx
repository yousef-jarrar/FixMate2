import { useAdminLocale } from '../adminLocale'
import styles from './messages.module.css'

export default function MessageStatus({ status, count }) {
  const { t } = useAdminLocale()
  return (
    <span className={styles.badge} data-state={status}>
      {t(status === 'pending' ? 'Awaiting review' : 'Reviewed')}
      {count != null && <strong>{count}</strong>}
    </span>
  )
}
