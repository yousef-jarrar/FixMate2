import { useAdminLocale } from '../adminLocale'
import AdminIconAction from './AdminIconAction'
import adminStyles from '../admin.module.css'
export default function AdminRequestStatus({ request, subject }) {
  const { t } = useAdminLocale()
  const { status, httpStatus, errors, retry } = request

  if (status === 'loading') return <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="status">{t('Loading {subject}.', { subject: t(subject) })}</p>
  if (status === 'forbidden') return <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="alert">{t('Administrator access is required.')}</p>
  if (status !== 'error') return null

  return (
    <div className={adminStyles['dashboard-message']} data-dashboard-message="" role="alert">
      {errors ? (
        <ul>{Object.entries(errors).map(([field, messages]) => <li key={field} dir="auto">{messages.join(' ')}</li>)}</ul>
      ) : (
        <>
          <p>{httpStatus === 404 ? t('Record not found.') : t('Could not load {subject}.', { subject: t(subject) })}</p>
          {httpStatus !== 404 && <AdminIconAction icon="retry" label="Try again" onClick={retry} />}
        </>
      )}
    </div>
  )
}
