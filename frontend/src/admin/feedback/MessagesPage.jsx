import { Link } from 'react-router-dom'
import AdminListing from '../shared/AdminListing'
import AdminSummary from '../shared/AdminSummary'
import AdminTable from '../shared/AdminTable'
import { label, recordLink } from '../shared/adminDisplay'

const fields = [
  { name: 'q', label: 'Search messages', placeholder: 'Subject, sender, or email', maxLength: 100 },
  { name: 'status', label: 'Status', options: ['pending', 'reviewed'] },
]

export default function MessagesPage({ onSessionExpired }) {
  return (
    <AdminListing title="Messages" endpoint="/api/admin/messages" fields={fields} onSessionExpired={onSessionExpired}
      summary={data => <AdminSummary items={[
        ['Total messages', data.totalCount], ['Pending', data.pendingCount], ['Reviewed', data.reviewedCount],
      ]} />}>
      {({ data, search }) => (
        <AdminTable label="Messages" rows={data.data} columns={[
          ['Message', message => <Link to={recordLink(`/admin/messages/${message.id}`, search)}>#{message.id} {message.subject}</Link>],
          ['Preview', message => <span dir="auto">{message.preview}</span>],
          ['Sender', message => message.sender_name], ['Role', message => label(message.sender_role)],
          ['Received', message => message.created_at], ['Status', message => label(message.status)],
        ]} />
      )}
    </AdminListing>
  )
}
