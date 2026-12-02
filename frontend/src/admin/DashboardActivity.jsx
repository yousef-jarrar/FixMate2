import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api'
import AdminDialog from './shared/AdminDialog'
import AdminIcon from './shared/AdminIcon'
import AdminTable from './shared/AdminTable'
import { label } from './shared/adminDisplay'

function ActivityEntries({ type, entries }) {
  if (!entries.length) return <p>No {type} recorded.</p>

  return entries.map(entry => (
    <article className="admin-feed-item" key={entry.id}>
      <div className="admin-feed-top">
        <strong>{type === 'reviews' ? entry.name || 'Reviewer' : `Request #${entry.id}`}</strong>
        <span className="admin-status" data-status={type === 'reviews' ? 'pending' : entry.status}>
          {type === 'reviews' ? `★ ${entry.rating}/5` : label(entry.status)}
        </span>
      </div>
      <p dir="auto">{entry.comment || entry.reason || 'No comment provided.'}</p>
      <small>{type === 'reviews' ? entry.reviewed_name : entry.name} {entry.date}</small>
      {entry.booking_id && <> · <Link to={`/admin/bookings/${entry.booking_id}`}>Booking #{entry.booking_id}</Link></>}
    </article>
  ))
}

function ActivityFeed({ type, title, preview, onSessionExpired }) {
  const [more, setMore] = useState([])
  const [next, setNext] = useState(preview.has_more ? 1 : null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function loadMore() {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get(`/api/admin/dashboard/activity/${type}?page=${next}`)
      setMore(current => [...current, ...data.data])
      setNext(data.next_page)
    } catch (failure) {
      if (failure.response?.status === 401) onSessionExpired()
      else setError('Could not load more activity. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const entries = [...new Map([...preview.data, ...more].map(entry => [entry.id, entry])).values()]

  return (
    <section className="dashboard-panel">
      <div className="admin-section-heading">
        <h2>{title}</h2>
        {preview.has_more && (
          <AdminDialog label={`More ${type}`} title={title} icon="more">
            {close => (
              <>
                <ActivityEntries type={type} entries={entries} />
                {error && <p role="alert">{error}</p>}
                <div className="admin-record-actions">
                  <button type="button" onClick={close}>Close</button>
                  {next !== null && <button type="button" onClick={loadMore} disabled={loading}>{loading ? 'Loading…' : 'Load more'}</button>}
                </div>
              </>
            )}
          </AdminDialog>
        )}
      </div>
      <div><ActivityEntries type={type} entries={preview.data} /></div>
    </section>
  )
}

export default function DashboardActivity({ data, onSessionExpired }) {
  const section = useRef(null)
  const { hash } = useLocation()
  useEffect(() => {
    if (hash === '#overview-activity') section.current.scrollIntoView()
  }, [hash])

  return (
    <>
      <div ref={section} className="admin-feed-grid" id="overview-activity">
        <ActivityFeed type="reviews" title="Latest reviews" preview={data.activity.reviews} onSessionExpired={onSessionExpired} />
        <ActivityFeed type="refunds" title="Latest refund requests" preview={data.activity.refunds} onSessionExpired={onSessionExpired} />
      </div>
      <section className="dashboard-panel">
        <div className="admin-section-heading">
          <h2>Recent users</h2>
          <Link className="admin-section-link" to="/admin/Users"><AdminIcon name="users" /> View users</Link>
        </div>
        <AdminTable label="Recent users" rows={data.recent_users} columns={[
          ['Name', user => <Link to={`/admin/Users/${user.id}`}>{user.name}</Link>],
          ['Email', user => <bdi>{user.email}</bdi>],
          ['Role', user => label(user.role)],
          ['Joined', user => user.created_at],
        ]} />
      </section>
      <section className="dashboard-panel">
        <div className="admin-section-heading">
          <h2>Recent technician applications</h2>
          <Link className="admin-section-link" to="/admin/admin-applications"><AdminIcon name="view" /> View applications</Link>
        </div>
        <AdminTable label="Recent technician applications" rows={data.recent_applications} columns={[
          ['Applicant', application => <Link to={`/admin/admin-applications/${application.id}`}>{application.name}</Link>],
          ['Work type', application => application.work_type],
          ['Status', application => label(application.status)],
          ['Applied', application => application.applied_at],
        ]} />
      </section>
    </>
  )
}
