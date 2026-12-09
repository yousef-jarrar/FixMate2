import useSiteLanguage from '../shared/useSiteLanguage'
import { Link, useLocation, useParams } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useAdminQuery from '../admin/useAdminQuery'
import useAuth from '../useAuth'
import CustomerBookingForm from './CustomerBookingForm'
import CustomerFavoriteButton from './CustomerFavoriteButton'
import CustomerQueryState from './CustomerQueryState'

export default function CustomerOfferPage() {
  const { t } = useSiteLanguage()
  const { offerId } = useParams()
  const { state } = useLocation()
  const { expireSession } = useAuth()
  const endpoint = '/api/customer/offers/' + encodeURIComponent(offerId)
  const query = useAdminQuery(endpoint, expireSession)
  const details = query.data ?? (query.status === 'loading' ? query.latestData : null)
  const offer = String(details?.data.id) === offerId ? details.data : null

  return (
    <>
      <Link className="customer-back" to={{ pathname: '/services', search: state?.filters ?? '' }}>
        <AdminIcon name="back" size={18} />{t('Browse services')}
      </Link>
      <header className="dashboard-heading"><h1 dir="auto">{offer?.name ?? 'Service offer'}</h1></header>
      {!offer && <CustomerQueryState query={query} loading="Loading the offer." error="Could not load this service offer." />}
      {offer && (
        <div className="customer-booking-page">
          <section className="dashboard-panel customer-offer-summary" aria-labelledby="customer-offer-details">
            <div className="customer-offer-summary-heading">
              <h2 id="customer-offer-details">{t('Offer details')}</h2>
              <CustomerFavoriteButton key={offer.id} offerId={offer.id} initialSaved={details.saved} />
            </div>
            <dl className="customer-details">
              <div><dt>{t('Technician')}</dt><dd dir="auto"><Link to={offer.technician_url}>{offer.technician}</Link></dd></div>
              <div><dt>{t('Category')}</dt><dd dir="auto">{offer.category}</dd></div>
              <div><dt>{t('Price')}</dt><dd><bdi>{offer.price} {t("JOD")}</bdi></dd></div>
              <div><dt>{t('Duration')}</dt><dd><bdi>{offer.duration_minutes} {t("min")}</bdi></dd></div>
              <div><dt>{t('Coverage')}</dt><dd><bdi>{offer.areas.length ? offer.areas.join(' · ') : t('Ask the technician')}</bdi></dd></div>
            </dl>
            <p dir="auto">{offer.description}</p>
          </section>
          <CustomerBookingForm key={offer.id} endpoint={endpoint} offer={offer}
            firstDate={details.first_date} lastDate={details.last_date} nextAvailableDate={details.next_available_date} updating={query.status === 'loading'} refreshOffer={query.retry} />
        </div>
      )}
    </>
  )
}
