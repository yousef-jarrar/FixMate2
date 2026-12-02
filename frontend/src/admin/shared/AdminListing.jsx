import { Link, useSearchParams } from 'react-router-dom'
import useAdminQuery from '../useAdminQuery'
import AdminFilters from './AdminFilters'
import AdminRequestStatus from './AdminRequestStatus'

function AdminPagination({ pagination, filters }) {
  const { current_page: current, last_page: last } = pagination

  function pageLink(page) {
    const params = new URLSearchParams(filters)
    if (page > 1) params.set('page', String(page))
    return { search: params.toString() }
  }

  if (current > last) return <Link className="admin-record-button" to={pageLink(last)}>Go to last page</Link>
  if (last <= 1) return null

  return (
    <nav className="admin-record-actions admin-record-pagination" aria-label="Pagination">
      {current > 1 && <Link className="admin-record-button" to={pageLink(current - 1)} rel="prev">Previous</Link>}
      <span>Page {current} of {last}</span>
      {current < last && <Link className="admin-record-button" to={pageLink(current + 1)} rel="next">Next</Link>}
    </nav>
  )
}

export default function AdminListing({ title, endpoint, fields = [], onSessionExpired, headerAction, summary, children }) {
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
      <header className="dashboard-heading">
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
          <section className="dashboard-panel admin-record-results" aria-label={`${title} results`}>
            <p>{data.pagination.total} {data.pagination.total === 1 ? 'result' : 'results'}</p>
            {children({ data, retry, search: search.toString() })}
            <AdminPagination pagination={data.pagination} filters={filters} />
          </section>
        </>
      )}
    </>
  )
}
