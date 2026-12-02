import { Link } from 'react-router-dom'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'
import AdminAction from '../shared/AdminAction'
import { label, recordLink } from '../shared/adminDisplay'

const fields = [
  { name: 'search', label: 'Search users', placeholder: 'Name or email' },
  { name: 'role', label: 'Role', options: ['customer', 'vendor', 'admin'] },
  { name: 'gender', label: 'Gender', options: ['male', 'female'] },
  { name: 'status', label: 'Status', options: ['active', 'inactive'] },
]

export default function UsersPage({ onSessionExpired }) {
  return (
    <AdminListing title="Users" endpoint="/api/admin/users" fields={fields} onSessionExpired={onSessionExpired}>
      {({ data, retry, search }) => {
        const firstRow = (data.pagination.current_page - 1) * data.pagination.per_page + 1
        const columns = [
          ['No.', (_, index) => firstRow + index],
          ['Name', user => <Link to={recordLink(`/admin/Users/${user.id}`, search)}>{user.name}</Link>],
          ['Status', user => <span className="admin-status" data-status={user.status}>{label(user.status)}</span>],
          ['Gender', user => label(user.gender)],
          ['Email', user => <bdi>{user.email}</bdi>],
          ['Role', user => label(user.role)],
          ['Actions', user => {
            if (user.id === data.viewer_id) return 'Your account'
            const active = user.status === 'active'
            const statusAction = active ? 'Deactivate' : 'Activate'
            const url = `/api/admin/users/${user.id}`

            return (
              <div className="admin-record-actions">
                <AdminAction label={statusAction} icon="power" title={`${statusAction} ${user.name}?`}
                  method="put" url={`${url}/status`} data={{ status: active ? 'inactive' : 'active' }}
                  onComplete={retry} onSessionExpired={onSessionExpired} />
                {user.role !== 'admin' && (
                  <AdminAction label="Delete" icon="delete" title={`Delete ${user.name}?`} danger
                    description="This permanently deletes the user account."
                    method="delete" url={url} confirmLabel="Confirm deletion"
                    onComplete={retry} onSessionExpired={onSessionExpired} />
                )}
              </div>
            )
          }],
        ]

        return <AdminTable label="Users" columns={columns} rows={data.data} />
      }}
    </AdminListing>
  )
}
