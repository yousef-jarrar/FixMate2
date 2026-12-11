import AdminIconAction from '../admin/shared/AdminIconAction'
import useSiteLanguage from '../shared/useSiteLanguage'
import adminStyles from '../admin/admin.module.css'
import customerStyles from './customer.module.css'

export default function CustomerQueryState({ query, loading, error }) {
  const { t } = useSiteLanguage()
  if (query.status === 'loading') return <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="status">{t(loading)}</p>
  if (query.httpStatus === 404) return <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="alert">{t('This offer is no longer available.')}</p>
  if (query.status === 'forbidden') return <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="alert">{t('Access is unavailable for this account.')}</p>
  if (query.status !== 'error') return null

  return (
    <div className={`${adminStyles['dashboard-message']} ${customerStyles['customer-query-error']}`} data-dashboard-message="">
      <p role="alert">{t(error)}</p>
      <AdminIconAction icon="retry" label="Try again" onClick={query.retry} />
    </div>
  )
}
