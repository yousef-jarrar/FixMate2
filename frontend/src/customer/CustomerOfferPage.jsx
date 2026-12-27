import quickRepairStyles from './quick-repair.module.css'
import useSiteLanguage from '../shared/useSiteLanguage'
import { Link, useLocation, useParams } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import { bookingUrls } from '../api/bookings'
import useAdminQuery from '../admin/useAdminQuery'
import useAuth from '../useAuth'
import useVisitDraft from './useVisitDraft'
import CustomerBookingForm from './CustomerBookingForm'
import CustomerFavoriteButton from './CustomerFavoriteButton'
import CustomerQueryState from './CustomerQueryState'
import styles from './booking-visit.module.css'

export default function CustomerOfferPage() {
  const { t } = useSiteLanguage()
  const { offerId } = useParams()
  const { state } = useLocation()
  const { visit } = useVisitDraft(offerId, state?.area || state?.position ? state : null)
  const { expireSession } = useAuth()
  const query = useAdminQuery(bookingUrls.customerOffer(offerId), expireSession)
  const details = query.data ?? (query.status === 'loading' ? query.latestData : null)
  const offer = String(details?.data.id) === offerId ? details.data : null

  return (
    <div className={styles.page}>
      <Link className={styles.back} to={{ pathname: '/services', search: state?.filters ?? '' }}>
        <AdminIcon name="back" size={18} />{t('Browse services')}
      </Link>
      <header className={styles.heading}>
        <h1>{t('Book a visit')}</h1>
        {offer && <p dir="auto">{offer.name}</p>}
      </header>
      {!offer && <CustomerQueryState query={query} loading="Loading the offer." error="Could not load this service offer." />}
      {offer && (
        <div className={styles.layout}>
          <aside className={[styles.panel, styles.summary].join(' ')} aria-labelledby="customer-offer-details">
            <div className={styles.summaryHeader}>
              <h2 id="customer-offer-details">{t('Offer details')}</h2>
              <CustomerFavoriteButton key={offer.id} offerId={offer.id} initialSaved={details.saved} />
            </div>
            <dl className={[styles.facts, styles.metrics].join(' ')}>
              <div><dt>{t('Price')}</dt><dd><bdi>{offer.price} {t('JOD')}</bdi></dd></div>
              <div><dt>{t('Duration')}</dt><dd><bdi>{offer.duration_minutes} {t('min')}</bdi></dd></div>
            </dl>
            <Link className={quickRepairStyles['quick-entry']} to={'/nearby?offer=' + offer.id} state={visit ?? state}>
              <AdminIcon name="tool" size={18} />
              {t('Request quick repair with this technician')}
            </Link>
            <dl className={styles.facts}>
              <div><dt>{t('Technician')}</dt><dd dir="auto"><Link to={offer.technician_url}>{offer.technician}</Link></dd></div>
              <div><dt>{t('Category')}</dt><dd dir="auto">{offer.category}</dd></div>
              <div className={styles.coverage}><dt>{t('Coverage')}</dt><dd dir="auto">{offer.areas.length ? offer.areas.join(' · ') : t('Ask the technician')}</dd></div>
            </dl>
            {offer.description && <p dir="auto">{offer.description}</p>}
          </aside>
          <CustomerBookingForm key={offer.id} offer={offer} visit={visit}
            availableDates={details.available_dates} firstDate={details.first_date} lastDate={details.last_date} nextAvailableDate={details.next_available_date} updating={query.status === 'loading'} refreshOffer={query.retry} />
        </div>
      )}
    </div>
  )
}
