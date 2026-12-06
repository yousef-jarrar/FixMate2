import AdminIconAction from '../admin/shared/AdminIconAction'
import useSiteLanguage from '../shared/useSiteLanguage'

export default function CustomerQueryState({ query, loading, error }) {
  const { t } = useSiteLanguage()
  if (query.status === 'loading') return <p className="dashboard-message" role="status">{t(loading)}</p>
  if (query.httpStatus === 404) return <p className="dashboard-message" role="alert">{t('This offer is no longer available.')}</p>
  if (query.status === 'forbidden') return <p className="dashboard-message" role="alert">{t('Access is unavailable for this account.')}</p>
  if (query.status !== 'error') return null

  return (
    <div className="dashboard-message customer-query-error">
      <p role="alert">{t(error)}</p>
      <AdminIconAction icon="retry" label="Try again" onClick={query.retry} />
    </div>
  )
}
