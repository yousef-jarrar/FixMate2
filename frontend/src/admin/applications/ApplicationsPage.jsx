import { useAdminLocale } from '../adminLocale'
import AdminIconAction from '../shared/AdminIconAction'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'
import { adminDate, label, recordLink } from '../shared/adminDisplay'

const fields = [
  { name: 'search', label: 'Search applications', maxLength: 100 },
  { name: 'status', label: 'Status', options: ['pending', 'approved', 'rejected', 'reviewed'] },
  { name: 'work_type', label: 'Work type', options: data => data?.work_types ?? [] },
]

export default function ApplicationsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  return (
    <AdminListing title={t('Technician applications')} endpoint="/api/admin/applications" fields={fields} onSessionExpired={onSessionExpired}>
      {({ data, search }) => (
        <AdminTable label={t('Technician applications')} rows={data.data} columns={[
          [t('Applicant'), application => application.name],
          [t('Work type'), application => application.work_type],
          [t('Applied'), application => adminDate(application.applied_at)],
          [t('Status'), application => t(label(application.status))],
          [t('Details'), application => <AdminIconAction icon="view" label="View application" to={recordLink(`/admin/admin-applications/${application.id}`, search)} />],
        ]} />
      )}
    </AdminListing>
  )
}
