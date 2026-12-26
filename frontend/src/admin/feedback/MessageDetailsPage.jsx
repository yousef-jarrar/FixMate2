import { Conversation } from '../../shared/SupportMessagesPage'
import { useAdminLocale } from '../adminLocale'
import AdminIcon from '../shared/AdminIcon'
import { label } from '../shared/adminDisplay'
import MessageStatus from './MessageStatus'
import styles from './messages.module.css'

export default function MessageDetailsPage() {
  const { t } = useAdminLocale()
  return (
    <Conversation>
      {message => (
        <aside className={styles.contact}>
          <h2><AdminIcon name="users" />{t(message.staff ? 'Technician' : 'Sender')}</h2>
          <MessageStatus status={message.status} />
          <strong><bdi>{message.sender_name || '–'}</bdi></strong>
          <small>{t(label(message.sender_role))}</small>
          <dl>
            <dt>{t('Email')}</dt>
            <dd><bdi>{message.sender_email || '–'}</bdi></dd>
            <dt>{t('Phone')}</dt>
            <dd>{message.sender_phone ? <a href={`tel:${message.sender_phone.replace(/[^+0-9]/g, '')}`}><bdi dir="ltr">{message.sender_phone}</bdi></a> : '–'}</dd>
          </dl>
        </aside>
      )}
    </Conversation>
  )
}
