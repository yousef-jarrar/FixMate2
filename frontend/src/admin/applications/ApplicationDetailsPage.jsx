import { useAdminLocale } from '../adminLocale'
import { useParams } from 'react-router-dom'
import AdminAction from '../shared/AdminAction'
import AdminDownload from '../shared/AdminDownload'
import AdminFields from '../shared/AdminFields'
import AdminRecordPage from '../shared/AdminRecordPage'
import { adminDate, label } from '../shared/adminDisplay'
import recordsStyles from '../shared/records.module.css'

export default function ApplicationDetailsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  const { recordId } = useParams()
  const endpoint = `/api/admin/applications/${encodeURIComponent(recordId)}`

  return (
    <AdminRecordPage title={t('Technician application')} endpoint={endpoint} back="/admin/admin-applications"
      backLabel={t('Back to applications')} onSessionExpired={onSessionExpired}>
      {(application, retry) => {
        const jordanian = application.nationality === 'jordanian'
        const documentFields = jordanian
          ? [[t('National number'), application.national_number]]
          : [
              [t('Country of origin'), application.country_of_origin],
              [t('Permit expiry'), adminDate(application.permit_expiry_date)],
              [t('Work permit'), application.permit_url && (
                <AdminDownload label={t('Download permit')} url={application.permit_url} fallbackName="work-permit" onSessionExpired={onSessionExpired} />
              )],
            ]

        return (
          <AdminFields title={application.name || t('Applicant')} fields={[
            [t('Status'), t(label(application.status))], [t('Work type'), application.work_type], [t('Experience (years)'), application.experience_years],
            [t('Applied'), adminDate(application.applied_at)], [t('About'), application.bio], [t('Nationality'), t(label(application.nationality))],
            ...documentFields,
          ]}>
            {application.status === 'pending' && (
              <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
                <AdminAction label={t('Approve')} title={t('Approve application?')} method="put" url={`${endpoint}/approve`}
                  formData={form => ({ permit_reviewed: form.has('permit_reviewed') })}
                  onComplete={retry} onSessionExpired={onSessionExpired}>
                  <label><input type="checkbox" name="permit_reviewed" required /> {t('I reviewed the applicant’s identity or work permit.')}</label>
                </AdminAction>
                <AdminAction icon="close" label={t('Reject')} title={t('Reject application?')} method="put" url={`${endpoint}/reject`}
                  danger onComplete={retry} onSessionExpired={onSessionExpired} />
              </div>
            )}
          </AdminFields>
        )
      }}
    </AdminRecordPage>
  )
}
