import { useAdminLocale } from '../adminLocale'
import { useParams } from 'react-router-dom'
import AdminRecordPage from '../shared/AdminRecordPage'
import AdminFields from '../shared/AdminFields'
import { label } from '../shared/adminDisplay'

export default function UserDetailsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  const { recordId } = useParams()

  return (
    <AdminRecordPage title={t('User profile')} endpoint={`/api/admin/users/${encodeURIComponent(recordId)}`}
      back="/admin/Users" backLabel={t('Back to users')} onSessionExpired={onSessionExpired}>
      {user => (
        <AdminFields title={user.name} fields={[
          [t('Role'), t(label(user.role))], [t('Status'), t(label(user.status))],
          [t('Location'), user.location], [t('Email'), user.email], [t('Phone'), user.phone],
        ]} />
      )}
    </AdminRecordPage>
  )
}
