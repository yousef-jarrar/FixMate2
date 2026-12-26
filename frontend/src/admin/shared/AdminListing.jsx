import { useAdminLocale } from '../adminLocale'
import AdminIconAction from './AdminIconAction'
import { useSearchParams } from 'react-router-dom'
import useAdminQuery from '../useAdminQuery'
import AdminFilters from './AdminFilters'
import AdminRequestStatus from './AdminRequestStatus'
import adminStyles from '../admin.module.css'
import recordsStyles from './records.module.css'

function AdminPagination({ pagination, filters }) {
  const { t } = useAdminLocale()
  const { current_page: current, last_page: last } = pagination

  function pageLink(page) {
    const params = new URLSearchParams(filters)
    if (page > 1) params.set('page', String(page))
    return { search: params.toString() }
  }

  if (current > last) return <AdminIconAction icon="last" label="Go to last page" directional to={pageLink(last)} />
  if (last <= 1) return null

  return (
    <nav className={`${recordsStyles['admin-record-actions']} ${recordsStyles['admin-record-pagination']}`} data-admin-record-actions="" aria-label={t('Pagination')}>
      {current > 1 && <AdminIconAction icon="back" label="Previous" directional to={pageLink(current - 1)} rel="prev" />}
      <span>{t('Page {current} of {last}', { current, last })}</span>
      {current < last && <AdminIconAction icon="next" label="Next" directional to={pageLink(current + 1)} rel="next" />}
    </nav>
  )
}

export default function AdminListing({ title, endpoint, fields = [], onSessionExpired, headerAction, summary, children }) {
  const { t } = useAdminLocale()
  const [search, setSearch] = useSearchParams()
  const filters = new URLSearchParams()
  for (const field of fields) {
    const value = search.get(field.name)
    if (value) filters.set(field.name, value)
  }
  const query = new URLSearchParams(filters)
  const page = Number(search.get('page'))
  if (Number.isSafeInteger(page) && page > 1) query.set('page', String(page))
  const request = useAdminQuery(query.size ? `${endpoint}?${query}` : endpoint, onSessionExpired)
  const { data, latestData, retry } = request

  function apply(values) {
    if (values.toString() === search.toString()) retry()
    else setSearch(values)
  }

  return (
    <>
      <header className={adminStyles['dashboard-heading']} data-dashboard-heading="">
        <h1>{title}</h1>
        {data && headerAction?.(data, retry)}
      </header>
      {fields.length > 0 && (
        <AdminFilters key={filters.toString()} fields={fields} filters={filters} data={latestData} onApply={apply} />
      )}
      <AdminRequestStatus request={request} subject={title.toLowerCase()} />
      {data && (
        <>
          {summary?.(data)}
          <section className={`${adminStyles['dashboard-panel']} ${recordsStyles['admin-record-results']}`} data-dashboard-panel="" aria-label={t('{title} results', { title })}>
            <p>{data.pagination.total} {data.pagination.total === 1 ? t('result') : t('results')}</p>
            {children({ data, retry, search: search.toString() })}
            <AdminPagination pagination={data.pagination} filters={filters} />
          </section>
        </>
      )}
    </>
  )
}
