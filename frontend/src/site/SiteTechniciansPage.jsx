import siteStyles from './site.module.css'
import { Link, useSearchParams } from 'react-router-dom'
import useAdminQuery from '../admin/useAdminQuery'
import RecordPagination from '../shared/RecordPagination'
import useSiteLanguage from '../shared/useSiteLanguage'
import useAuth from '../useAuth'
import AdminIcon from '../admin/shared/AdminIcon'
import TechnicianPhoto from './TechnicianPhoto'
import techniciansStyles from './technicians.module.css'

function TechnicianCard({ technician, profileLabel }) {
  return <article className={`${siteStyles['site-technician-card']} ${techniciansStyles['site-technician-card']}`}>
    <TechnicianPhoto technician={technician} className={techniciansStyles['directory-portrait']} />
    <div className={techniciansStyles['directory-card-body']}>
      {technician.trade && <p className={techniciansStyles['directory-trade']}><bdi>{technician.trade}</bdi></p>}
      <h2><bdi>{technician.name}</bdi></h2>
      {technician.location && <p className={techniciansStyles['technician-place']}><AdminIcon name="pin" size={16} /><bdi>{technician.location}</bdi></p>}
      {technician.bio && <p className={techniciansStyles['directory-bio']}><bdi>{technician.bio}</bdi></p>}
      <Link to={'/technicians/' + technician.id} className={techniciansStyles['directory-profile-link']}>
        {profileLabel}<AdminIcon name="next" size={18} />
      </Link>
    </div>
  </article>
}

export default function SiteTechniciansPage() {
  const { t } = useSiteLanguage()
  const [params, setParams] = useSearchParams()
  const { expireSession } = useAuth()
  const query = useAdminQuery('/api/site/technicians?' + params, expireSession)
  const search = params.get('search') ?? ''
  const trade = params.get('trade') ?? ''

  function changeFilter(name, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    next.delete('page')
    setParams(next, { replace: true })
  }

  function changePage(page) {
    const next = new URLSearchParams(params)
    next.set('page', page)
    setParams(next)
  }

  return <div className={`${siteStyles['site-wrap']} ${techniciansStyles['technician-directory']}`}>
    <header className={techniciansStyles['directory-heading']}>
      <h1>{t('Technicians')}</h1>
      <p>{t('Browse technicians with services available to book.')}</p>
    </header>

    <div className={techniciansStyles['directory-filters']} role="search" aria-label={t('Technicians')}>
      <label>
        <span>{t('Technician name')}</span>
        <span className={techniciansStyles['directory-search']}>
          <AdminIcon name="search" size={18} />
          <input type="search" value={search} maxLength={100}
            placeholder={t('Search by technician name')}
            onChange={event => changeFilter('search', event.target.value)} />
        </span>
      </label>
      <label>
        <span>{t('Technician specialty')}</span>
        <select value={trade} onChange={event => changeFilter('trade', event.target.value)}>
          <option value="">{t('All specialties')}</option>
          {(query.latestData?.trades ?? []).map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      {(search || trade) && <Link className={techniciansStyles['directory-clear']} to="/technicians">{t('Clear filters')}</Link>}
    </div>

    <section className={techniciansStyles['directory-results']} aria-label={t('Technicians')} aria-busy={query.status === 'loading'}>
      {query.status === 'loading' && <p className={techniciansStyles['directory-feedback']} role="status">{t('Loading technicians.')}</p>}
      {query.status === 'error' && <div className={techniciansStyles['directory-feedback']}>
        <p role="alert">{t('Could not load technicians.')}</p>
        <button type="button" className={siteStyles['site-button']} data-site-button="" onClick={query.retry}>{t('Try again')}</button>
      </div>}
      {query.data && <>
        {query.data.data.length > 0 ? <div className={`${siteStyles['site-technician-grid']} ${techniciansStyles['site-technician-grid']}`}>
          {query.data.data.map(technician => <TechnicianCard key={technician.id} technician={technician} profileLabel={t('View technician profile')} />)}
        </div> : <p className={techniciansStyles['directory-feedback']} role="status">{t('No technicians found.')}</p>}
        <RecordPagination pagination={query.data} label="Technician pages" onPageChange={changePage} />
      </>}
    </section>
  </div>
}
