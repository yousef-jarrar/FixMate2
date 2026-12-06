import { useAdminLocale } from '../adminLocale'
import { Link } from 'react-router-dom'
import AdminListing from '../shared/AdminListing'
import AdminSummary from '../shared/AdminSummary'
import AdminTable from '../shared/AdminTable'
import { adminDate, label, recordLink } from '../shared/adminDisplay'

const fields = [
  { name: 'q', label: 'Search messages', placeholder: 'Subject, sender, or email', maxLength: 100 },
  { name: 'status', label: 'Status', options: ['pending', 'reviewed'] },
]

export default function MessagesPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  return (
    <AdminListing title={t('Messages')} endpoint="/api/admin/messages" fields={fields} onSessionExpired={onSessionExpired}
      summary={data => <AdminSummary items={[
        [t('Total messages'), data.totalCount], [t('Pending'), data.pendingCount], [t('Reviewed'), data.reviewedCount],
      ]} />}>
      {({ data, search }) => (
        <AdminTable label={t('Messages')} rows={data.data} columns={[
          [t('Message'), message => <Link to={recordLink(`/admin/messages/${message.id}`, search)}>#{message.id} {message.subject}</Link>],
          [t('Preview'), message => <span dir="auto">{message.preview}</span>],
          [t('Sender'), message => message.sender_name], [t('Role'), message => t(label(message.sender_role))],
          [t('Received'), message => adminDate(message.created_at)], [t('Status'), message => t(label(message.status))],
        ]} />
      )}
    </AdminListing>
  )
}
