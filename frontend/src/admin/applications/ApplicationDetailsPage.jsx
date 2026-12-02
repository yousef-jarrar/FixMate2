import { useParams } from 'react-router-dom'
import AdminAction from '../shared/AdminAction'
import AdminDownload from '../shared/AdminDownload'
import AdminFields from '../shared/AdminFields'
import AdminRecordPage from '../shared/AdminRecordPage'
import { label } from '../shared/adminDisplay'

export default function ApplicationDetailsPage({ onSessionExpired }) {
  const { recordId } = useParams()
  const endpoint = `/api/admin/applications/${encodeURIComponent(recordId)}`

  return (
    <AdminRecordPage title="Technician application" endpoint={endpoint} back="/admin/admin-applications"
      backLabel="Back to applications" onSessionExpired={onSessionExpired}>
      {(application, retry) => {
        const jordanian = application.nationality === 'jordanian'
        const documentFields = jordanian
          ? [['National number', application.national_number]]
          : [
              ['Permit expiry', application.permit_expiry_date],
              ['Work permit', application.permit_url && (
                <AdminDownload label="Download permit" url={application.permit_url} fallbackName="work-permit" onSessionExpired={onSessionExpired} />
              )],
            ]

        return (
          <AdminFields title={application.name || 'Applicant'} fields={[
            ['Status', label(application.status)], ['Work type', application.work_type], ['Experience (years)', application.experience_years],
            ['Applied', application.applied_at], ['About', application.bio], ['Nationality', label(application.nationality)],
            ...documentFields,
          ]}>
            {application.status === 'pending' && (
              <div className="admin-record-actions">
                <AdminAction label="Approve" title="Approve application?" method="put" url={`${endpoint}/approve`}
                  formData={form => ({ permit_reviewed: form.has('permit_reviewed') })}
                  onComplete={retry} onSessionExpired={onSessionExpired}>
                  <label><input type="checkbox" name="permit_reviewed" required /> I reviewed the applicant’s identity or work permit.</label>
                </AdminAction>
                <AdminAction label="Reject" title="Reject application?" method="put" url={`${endpoint}/reject`}
                  danger onComplete={retry} onSessionExpired={onSessionExpired} />
              </div>
            )}
          </AdminFields>
        )
      }}
    </AdminRecordPage>
  )
}
