import EmptyIllustration from '../shared/EmptyIllustration'
import CardSkeleton from '../shared/CardSkeleton'
import siteStyles from './site.module.css'
import techniciansStyles from './technicians.module.css'
import { Link, useSearchParams } from 'react-router-dom'
import useAdminQuery from '../admin/useAdminQuery'
import RecordPagination from '../shared/RecordPagination'
import useSiteLanguage from '../shared/useSiteLanguage'
import useAuth from '../useAuth'
import SiteCatalogFilters from './SiteCatalogFilters'
import SiteCategoryGrid from './SiteCategoryGrid'
import SiteOfferCard from './SiteOfferCard'
import catalogStyles from './catalog.module.css'

export default function SiteServicesPage({ categoriesView = false }) {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const [filters, setFilters] = useSearchParams()
  const basePath = categoriesView ? '/categories' : '/services'
  const catalog = useAdminQuery('/api/site' + (categoriesView ? '/categories' : '/offers') + '?' + filters, expireSession)
  const options = catalog.latestData
  const categories = options?.categories ?? []
  const selectedCategory = categories.find(category => String(category.id) === filters.get('category'))
  const heading = categoriesView ? t('Service categories') : selectedCategory?.name ?? t('Maintenance services')
  const data = catalog.data ?? (catalog.status === 'loading' ? catalog.latestData : null)
  const results = data?.data ?? []
  const pagination = data?.meta ?? data
  const total = pagination?.total ?? 0
  const servicePath = '/services' + (filters.size ? '?' + filters : '')
  const tabFilters = new URLSearchParams(filters)
  tabFilters.delete('page')
  const tabSearch = tabFilters.size ? '?' + tabFilters : ''

  function changePage(page) {
    const next = new URLSearchParams(filters)
    next.set('page', page)
    setFilters(next)
  }

  return <div className={`${catalogStyles['site-catalog']} ${siteStyles['site-catalog']}`} data-categories={categoriesView}>
    <header className={`${catalogStyles['site-catalog-hero']} ${siteStyles['site-catalog-hero']}`}>
      <div className={catalogStyles['catalog-hero-copy']}>
        <h1 dir="auto">{heading}</h1>
        <p>{t(categoriesView ? 'Choose a type of maintenance to see available offers.' : 'Find an offer for the work you need and compare prices and visit durations.')}</p>
        <nav className={catalogStyles['catalog-switch']} aria-label={t('Browse maintenance services')}>
          <Link to={'/services' + tabSearch} aria-current={!categoriesView ? 'page' : undefined}>{t('Services')}</Link>
          <Link to={'/categories' + tabSearch} aria-current={categoriesView ? 'page' : undefined}>{t('Service categories')}</Link>
        </nav>
      </div>
    </header>
    <div className={`${siteStyles['site-section']} ${catalogStyles['site-catalog-layout']} ${siteStyles['site-catalog-layout']}`}>
      <SiteCatalogFilters filters={filters} categories={categories} optionsReady={Boolean(options)}
        locations={options?.locations ?? {}} basePath={basePath} onApply={setFilters} />
      <section className={catalogStyles['catalog-results']} aria-label={t(categoriesView ? 'Service categories' : 'Service results')} aria-busy={catalog.status === 'loading'}>
        {catalog.status === 'loading' && !data && <CardSkeleton count={categoriesView ? 4 : 3} label={t(categoriesView ? 'Loading categories.' : 'Loading services.')} />}
        {catalog.status === 'error' && <div className={siteStyles['site-feedback']}>
          <p role="alert">{t(catalog.httpStatus === 422 ? 'Check your filters and try again.' : categoriesView ? 'Could not load categories.' : 'Could not load services.')}</p>
          {catalog.httpStatus === 422 ? <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to={basePath}>{t('Clear filters')}</Link>
            : <button className={siteStyles['site-button']} data-site-button="" onClick={catalog.retry}>{t('Try again')}</button>}
        </div>}
        {data && <>
          <div className={`${catalogStyles['site-result-heading']} ${siteStyles['site-result-heading']}`}>
            <h2 dir="auto">{categoriesView ? t('Matching categories') : t('Service results')}</h2>
            <p role="status">{catalog.status === 'loading' ? t('Updating results…')
              : <>{total} {t(categoriesView ? (total === 1 ? 'Category' : 'Categories') : (total === 1 ? 'offer' : 'offers'))}</>}</p>
          </div>
          {results.length === 0 && catalog.status === 'ready' && <p className={siteStyles['site-feedback']}><EmptyIllustration />{t('No results match these filters.')}</p>}
          {categoriesView ? <SiteCategoryGrid categories={results} filters={filters} /> : <div className={`${catalogStyles['site-offer-grid']} ${siteStyles['site-offer-grid']}`}>
            {results.map(offer => <SiteOfferCard key={offer.id} offer={offer} servicePath={servicePath}
              saved={data.saved_ids?.includes(offer.id) ?? false} />)}
          </div>}
          {catalog.status === 'ready' && <RecordPagination pagination={pagination} label={categoriesView ? 'Category pages' : 'Service pages'} onPageChange={changePage} />}
        </>}
      </section>
    </div>
  </div>
}
