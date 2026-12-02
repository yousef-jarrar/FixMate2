import { useParams } from 'react-router-dom'
import AdminRecordPage from '../shared/AdminRecordPage'
import AdminFields from '../shared/AdminFields'
import { label } from '../shared/adminDisplay'

export default function UserDetailsPage({ onSessionExpired }) {
  const { recordId } = useParams()

  return (
    <AdminRecordPage title="User profile" endpoint={`/api/admin/users/${encodeURIComponent(recordId)}`}
      back="/admin/Users" backLabel="Back to users" onSessionExpired={onSessionExpired}>
      {user => (
        <AdminFields title={user.name} fields={[
          ['Role', label(user.role)], ['Status', label(user.status)],
          ['Location', user.location], ['Email', user.email], ['Phone', user.phone],
        ]} />
      )}
    </AdminRecordPage>
  )
}
