import { Link, useSearchParams } from 'react-router-dom'
import useAdminQuery from '../admin/useAdminQuery'
import RecordPagination from '../shared/RecordPagination'
import useSiteLanguage from '../shared/useSiteLanguage'
import useAuth from '../useAuth'
import AdminIcon from '../admin/shared/AdminIcon'
import TechnicianPhoto from './TechnicianPhoto'
import './technicians.css'

export default function SiteTechniciansPage() {
  const { t } = useSiteLanguage()
  const [params, setParams] = useSearchParams()
  const { expireSession } = useAuth()
  const query = useAdminQuery('/api/site/technicians?' + params, expireSession)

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

  return <>
    <header className="site-catalog-hero">
      <div className="site-wrap">
        <h1>{t('Technicians')}</h1>
        <p>{t('Browse technicians with services available to book.')}</p>
        <div className="site-catalog-search" role="search">
          <input type="search" value={params.get('search') ?? ''} maxLength={100}
            aria-label={t('Technician name')} placeholder={t('Search by technician name')}
            onChange={event => changeFilter('search', event.target.value)} />
          <select aria-label={t('Technician specialty')} value={params.get('trade') ?? ''}
            onChange={event => changeFilter('trade', event.target.value)}>
            <option value="">{t('All specialties')}</option>
            {(query.latestData?.trades ?? []).map(trade => <option key={trade.value} value={trade.value}>{trade.label}</option>)}
          </select>
        </div>
      </div>
    </header>
    <section className="site-wrap site-section" aria-label={t('Technicians')}>
      {query.status === 'loading' && <p className="site-feedback" role="status">{t('Loading technicians.')}</p>}
      {query.status === 'error' && <div className="site-feedback">
        <p role="alert">{t('Could not load technicians.')}</p>
        <button type="button" className="site-button" onClick={query.retry}>{t('Try again')}</button>
      </div>}
      {query.data && <>
        {query.data.data.length === 0 && <p className="site-feedback">{t('No technicians found.')}</p>}
        <div className="site-technician-grid">
          {query.data.data.map(technician => <article key={technician.id} className="site-technician-card">
            <TechnicianPhoto technician={technician} className="directory-portrait" />
            <div className="directory-card-body">
              {technician.trade && <p className="technician-trade" dir="auto">{technician.trade}</p>}
              <h2 dir="auto">{technician.name}</h2>
              {technician.location && <p className="technician-place"><AdminIcon name="pin" size={16} /><bdi>{technician.location}</bdi></p>}
              {technician.bio && <p className="directory-bio" dir="auto">{technician.bio}</p>}
              <Link to={'/technicians/' + technician.id} className="site-button">{t('View technician profile')} <AdminIcon name="next" size={16} /></Link>
            </div>
          </article>)}
        </div>
        <RecordPagination pagination={query.data} label="Technician pages" onPageChange={changePage} />
      </>}
    </section>
  </>
}
