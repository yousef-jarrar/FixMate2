import { useParams } from 'react-router-dom'
import AdminAction from '../shared/AdminAction'
import AdminFields from '../shared/AdminFields'
import AdminRecordPage from '../shared/AdminRecordPage'
import { label } from '../shared/adminDisplay'

export default function MessageDetailsPage({ onSessionExpired }) {
  const { recordId } = useParams()
  const endpoint = `/api/admin/messages/${encodeURIComponent(recordId)}`

  return (
    <AdminRecordPage title={`Message #${recordId}`} endpoint={endpoint}
      back="/admin/messages" backLabel="Back to messages" onSessionExpired={onSessionExpired}>
      {(message, retry) => (
        <AdminFields title={message.subject} fields={[
          ['Message', message.message], ['Sender', message.sender_name], ['Role', label(message.sender_role)],
          ['Email', message.sender_email], ['Phone', message.sender_phone], ['Received', message.created_at],
          ['Status', label(message.status)], ['Reviewed at', message.reviewed_at],
        ]}>
          {message.status === 'pending' && (
            <div className="admin-record-actions">
              <AdminAction label="Mark as reviewed" title="Mark this message as reviewed?" method="patch" url={endpoint}
                onComplete={retry} onSessionExpired={onSessionExpired} />
            </div>
          )}
        </AdminFields>
      )}
    </AdminRecordPage>
  )
}
