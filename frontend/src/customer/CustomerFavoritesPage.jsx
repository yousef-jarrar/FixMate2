import useSiteLanguage from '../shared/useSiteLanguage'
import { Link, useSearchParams } from 'react-router-dom'
import { favoritesUrl } from '../api/favorites'
import useAdminQuery from '../admin/useAdminQuery'
import useAuth from '../useAuth'
import RecordPagination from '../shared/RecordPagination'
import CustomerQueryState from './CustomerQueryState'
import SiteOfferCard from '../site/SiteOfferCard'
import quickRepairStyles from './quick-repair.module.css'
import catalogStyles from '../site/catalog.module.css'
import homeMaintenanceHouseStyles from '../site/home-maintenance-house.module.css'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'

export default function CustomerFavoritesPage() {
  const { t } = useSiteLanguage()
  const [params, setParams] = useSearchParams()
  const { expireSession } = useAuth()
  const query = useAdminQuery(favoritesUrl + '?page=' + encodeURIComponent(params.get('page') ?? '1'), expireSession)

  return <>
    <header className={`${quickRepairStyles['site-section-heading']} ${homeMaintenanceHouseStyles['site-section-heading']} ${siteStyles['site-section-heading']}`}>
      <div><h2>{t('Your saved services')}</h2><p>{t('Keep the offers you like in one place.')}</p></div>
      <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to="/services">{t('Browse services')}</Link>
    </header>
    <section>
      <CustomerQueryState query={query} loading="Loading favorites." error="Could not load favorites." />
      {query.status === 'ready' && <>
        {query.data.data.length ? <div className={`${catalogStyles['site-offer-grid']} ${siteStyles['site-offer-grid']}`}>
          {query.data.data.map(offer => <SiteOfferCard key={offer.id} offer={offer} saved onSavedChange={query.retry} />)}
        </div> : <div className={siteStyles['site-empty-favorites']}>
          <h3>{t("You haven't saved any offers yet.")}</h3>
          <p>{t('Use the heart on any service to save it.')}</p>
          <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to="/services">{t('Browse services')}</Link>
        </div>}
        <RecordPagination pagination={query.data.meta} label="Favorite pages" onPageChange={page => setParams({ page })} />
      </>}
    </section>
  </>
}
