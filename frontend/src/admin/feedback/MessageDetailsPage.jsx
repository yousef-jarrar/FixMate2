import { useAdminLocale } from '../adminLocale'
import { useParams } from 'react-router-dom'
import AdminAction from '../shared/AdminAction'
import AdminFields from '../shared/AdminFields'
import AdminRecordPage from '../shared/AdminRecordPage'
import { adminDate, label } from '../shared/adminDisplay'
import recordsStyles from '../shared/records.module.css'

export default function MessageDetailsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  const { recordId } = useParams()
  const endpoint = `/api/admin/messages/${encodeURIComponent(recordId)}`

  return (
    <AdminRecordPage title={t('Message #{id}', { id: recordId })} endpoint={endpoint}
      back="/admin/messages" backLabel={t('Back to messages')} onSessionExpired={onSessionExpired}>
      {(message, retry) => (
        <AdminFields title={message.subject} fields={[
          [t('Message'), message.message], [t('Sender'), message.sender_name], [t('Role'), t(label(message.sender_role))],
          [t('Email'), message.sender_email], [t('Phone'), message.sender_phone], [t('Received'), adminDate(message.created_at)],
          [t('Status'), t(label(message.status))], [t('Reviewed at'), adminDate(message.reviewed_at)],
        ]}>
          {message.status === 'pending' && (
            <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
              <AdminAction label={t('Mark as reviewed')} title={t('Mark this message as reviewed?')} method="patch" url={endpoint}
                onComplete={retry} onSessionExpired={onSessionExpired} />
            </div>
          )}
        </AdminFields>
      )}
    </AdminRecordPage>
  )
}
