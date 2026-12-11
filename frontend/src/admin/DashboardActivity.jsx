import { useAdminLocale } from './adminLocale'
import AdminIconAction from './shared/AdminIconAction'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getDashboardActivity } from '../api/dashboard'
import AdminDialog from './shared/AdminDialog'
import AdminTable from './shared/AdminTable'
import { adminDate, label } from './shared/adminDisplay'
import useRatingScore from '../shared/useRatingScore'
import adminOverviewStyles from './admin-overview.module.css'
import adminStyles from './admin.module.css'
import dashboardStyles from './dashboard.module.css'
import recordsStyles from './shared/records.module.css'

function ActivityEntries({ type, entries }) {
  const { t } = useAdminLocale()
  const ratingScore = useRatingScore()
  if (!entries.length) return <p>{t(type === 'reviews' ? 'No reviews recorded.' : 'No refunds recorded.')}</p>

  return entries.map(entry => (
    <article className={dashboardStyles['admin-feed-item']} key={entry.id}>
      <div className={dashboardStyles['admin-feed-top']}>
        <strong>{type === 'reviews' ? entry.name || t('Reviewer') : t('Request #{id}', { id: entry.id })}</strong>
        <span className={recordsStyles['admin-status']} data-admin-status="" data-status={type === 'reviews' ? 'pending' : entry.status}>
          {type === 'reviews' ? <bdi dir="ltr">★ {ratingScore(entry.rating)}</bdi> : t(label(entry.status))}
        </span>
      </div>
      <p dir="auto">{entry.comment || entry.reason || t('No comment provided.')}</p>
      <small>{type === 'reviews' ? entry.reviewed_name : entry.name} <bdi>{adminDate(entry.date)}</bdi></small>
      {entry.booking_id && <> · <Link to={`/admin/bookings/${entry.booking_id}`}>{t('Booking #{id}', { id: entry.booking_id })}</Link></>}
    </article>
  ))
}

function ActivityFeed({ type, title, preview, onSessionExpired }) {
  const { t } = useAdminLocale()
  const [more, setMore] = useState([])
  const [next, setNext] = useState(preview.has_more ? 1 : null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function loadMore() {
    setLoading(true)
    setError('')
    try {
      const data = await getDashboardActivity(type, next)
      setMore(current => [...current, ...data.data])
      setNext(data.next_page)
    } catch (failure) {
      if (failure.response?.status === 401) onSessionExpired()
      else setError(t('Could not load more activity. Try again.'))
    } finally {
      setLoading(false)
    }
  }

  const entries = [...new Map([...preview.data, ...more].map(entry => [entry.id, entry])).values()]

  return (
    <section className={adminStyles['dashboard-panel']} data-dashboard-panel="">
      <div className={dashboardStyles['admin-section-heading']}>
        <h2>{title}</h2>
        {preview.has_more && (
          <AdminDialog label={t(type === 'reviews' ? 'More reviews' : 'More refunds')} title={title} icon="more">
            {close => (
              <>
                <ActivityEntries type={type} entries={entries} />
                {error && <p role="alert">{error}</p>}
                <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
                  <AdminIconAction icon="close" label="Close" onClick={close} />
                  {next !== null && <AdminIconAction icon="plus" label={loading ? 'Loading…' : 'Load more'} onClick={loadMore} disabled={loading} />}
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
  const { t } = useAdminLocale()
  const section = useRef(null)
  const { hash } = useLocation()
  useEffect(() => {
    if (hash === '#overview-activity') section.current.scrollIntoView()
  }, [hash])

  return (
    <>
      <div ref={section} className={`${adminOverviewStyles['admin-feed-grid']} ${dashboardStyles['admin-feed-grid']}`} id="overview-activity">
        <ActivityFeed type="reviews" title={t('Latest reviews')} preview={data.activity.reviews} onSessionExpired={onSessionExpired} />
        <ActivityFeed type="refunds" title={t('Latest refund requests')} preview={data.activity.refunds} onSessionExpired={onSessionExpired} />
      </div>
      <section className={adminStyles['dashboard-panel']} data-dashboard-panel="">
        <div className={dashboardStyles['admin-section-heading']}>
          <h2>{t('Recent users')}</h2>
          <AdminIconAction icon="users" label="View users" to="/admin/Users" />
        </div>
        <AdminTable label={t('Recent users')} rows={data.recent_users} columns={[
          [t('Name'), user => <Link to={`/admin/Users/${user.id}`}>{user.name}</Link>],
          [t('Email'), user => <bdi>{user.email}</bdi>],
          [t('Role'), user => t(label(user.role))],
          [t('Joined'), user => adminDate(user.created_at)],
        ]} />
      </section>
      <section className={adminStyles['dashboard-panel']} data-dashboard-panel="">
        <div className={dashboardStyles['admin-section-heading']}>
          <h2>{t('Recent technician applications')}</h2>
          <AdminIconAction icon="applications" label="View applications" to="/admin/admin-applications" />
        </div>
        <AdminTable label={t('Recent technician applications')} rows={data.recent_applications} columns={[
          [t('Applicant'), application => <Link to={`/admin/admin-applications/${application.id}`}>{application.name}</Link>],
          [t('Work type'), application => application.work_type],
          [t('Status'), application => t(label(application.status))],
          [t('Applied'), application => adminDate(application.applied_at)],
        ]} />
      </section>
    </>
  )
}
