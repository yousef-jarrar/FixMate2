import { useAdminLocale } from '../adminLocale'
import { Link } from 'react-router-dom'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'
import AdminAction from '../shared/AdminAction'
import { label, recordLink } from '../shared/adminDisplay'
import recordsStyles from '../shared/records.module.css'

const fields = [
  { name: 'search', label: 'Search users', placeholder: 'Name or email' },
  { name: 'role', label: 'Role', options: ['customer', 'vendor', 'admin'] },
  { name: 'gender', label: 'Gender', options: ['male', 'female'] },
  { name: 'status', label: 'Status', options: ['active', 'inactive'] },
]

export default function UsersPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  return (
    <AdminListing title={t('Users')} endpoint="/api/admin/users" fields={fields} onSessionExpired={onSessionExpired}>
      {({ data, retry, search }) => {
        const firstRow = (data.pagination.current_page - 1) * data.pagination.per_page + 1
        const columns = [
          [t('No.'), (_, index) => firstRow + index],
          [t('Name'), user => <Link to={recordLink(`/admin/Users/${user.id}`, search)}>{user.name}</Link>],
          [t('Status'), user => <span className={recordsStyles['admin-status']} data-admin-status="" data-status={user.status}>{t(label(user.status))}</span>],
          [t('Gender'), user => t(label(user.gender))],
          [t('Email'), user => <bdi>{user.email}</bdi>],
          [t('Role'), user => t(label(user.role))],
          [t('Actions'), user => {
            if (user.id === data.viewer_id) return t('Your account')
            const active = user.status === 'active'
            const statusAction = active ? 'Deactivate' : 'Activate'
            const url = `/api/admin/users/${user.id}`

            return (
              <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
                <AdminAction label={t(statusAction)} icon="power" title={t('{action} {name}?', { action: t(statusAction), name: user.name })}
                  method="put" url={`${url}/status`} data={{ status: active ? 'inactive' : 'active' }}
                  onComplete={retry} onSessionExpired={onSessionExpired} />
                {user.role !== 'admin' && (
                  <AdminAction icon="delete" label={t('Delete')} title={t('Delete {name}?', { name: user.name })} danger
                    description={t('This permanently deletes the user account.')}
                    method="delete" url={url} confirmLabel={t('Confirm deletion')}
                    onComplete={retry} onSessionExpired={onSessionExpired} />
                )}
              </div>
            )
          }],
        ]

        return <AdminTable label={t('Users')} columns={columns} rows={data.data} />
      }}
    </AdminListing>
  )
}
