import TechnicianComposer from './TechnicianComposer'
import { Link } from 'react-router-dom'
import { useAdminLocale } from '../adminLocale'
import AdminListing from '../shared/AdminListing'
import AdminIcon from '../shared/AdminIcon'
import { adminDate, label, recordLink } from '../shared/adminDisplay'
import MessageStatus from './MessageStatus'
import styles from './messages.module.css'

const fields = [
  { name: 'q', label: 'Search messages', placeholder: 'Subject, sender, or email', maxLength: 100 },
  { name: 'status', label: 'Status', options: ['pending', 'reviewed'] },
]

export default function MessagesPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  return (
    <div className={styles.inbox}>
      <TechnicianComposer onSessionExpired={onSessionExpired} />
      <AdminListing title={t('Messages')} endpoint="/api/admin/messages" fields={fields} onSessionExpired={onSessionExpired}
        headerAction={data => (
          <div className={styles.counts}>
            <span>{t('Total messages')} <strong>{data.totalCount}</strong></span>
            <MessageStatus status="pending" count={data.pendingCount} />
            <MessageStatus status="reviewed" count={data.reviewedCount} />
          </div>
        )}>
        {({ data, search }) => data.data.length === 0 ? <p>{t('No records found.')}</p> : (
          <ul className={styles.list}>
            {data.data.map(message => (
              <li key={message.id}>
                <Link className={styles.item} to={recordLink(`/admin/messages/${message.id}`, search)}>
                  <span className={styles.sender}>
                    <span className={styles.avatar}><AdminIcon name="users" /></span>
                    <span><strong><bdi>{message.sender_name || '–'}</bdi></strong><small>{t(label(message.sender_role))}</small></span>
                  </span>
                  <span className={styles.preview}>
                    <strong><bdi>{message.subject}</bdi></strong>
                    <small><bdi>{message.preview}</bdi></small>
                  </span>
                  <span className={styles.stamp}>
                    <MessageStatus status={message.status} />
                    <small>{adminDate(message.last_activity)}</small>
                  </span>
                  <span className={styles.arrow}><AdminIcon name="next" /></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </AdminListing>
    </div>
  )
}
