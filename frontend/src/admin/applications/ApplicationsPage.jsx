import { Link } from 'react-router-dom'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'
import { label, recordLink } from '../shared/adminDisplay'

const fields = [
  { name: 'search', label: 'Search applications', maxLength: 100 },
  { name: 'status', label: 'Status', options: ['pending', 'approved', 'rejected', 'reviewed'] },
  { name: 'work_type', label: 'Work type', options: data => data?.work_types ?? [] },
]

export default function ApplicationsPage({ onSessionExpired }) {
  return (
    <AdminListing title="Technician applications" endpoint="/api/admin/applications" fields={fields} onSessionExpired={onSessionExpired}>
      {({ data, search }) => (
        <AdminTable label="Technician applications" rows={data.data} columns={[
          ['Applicant', application => application.name],
          ['Work type', application => application.work_type],
          ['Applied', application => application.applied_at],
          ['Status', application => label(application.status)],
          ['Details', application => <Link to={recordLink(`/admin/admin-applications/${application.id}`, search)}>View application</Link>],
        ]} />
      )}
    </AdminListing>
  )
}
