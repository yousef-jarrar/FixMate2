import BookingNotice from '../shared/BookingNotice'
import useSiteLanguage from '../shared/useSiteLanguage'
import { Link, useLocation, useParams } from 'react-router-dom'
import useAdminQuery from '../admin/useAdminQuery'
import AdminIcon from '../admin/shared/AdminIcon'
import useAuth from '../useAuth'
import CustomerFavoriteButton from '../customer/CustomerFavoriteButton'
import serviceImage from './serviceImages'

export default function SiteOfferPage() {
  const { t } = useSiteLanguage()
  const { offerId } = useParams()
  const { state } = useLocation()
  const { user, checking, expireSession } = useAuth()
  const query = useAdminQuery('/api/site/offers/' + encodeURIComponent(offerId), expireSession)
  const offer = query.data?.data
  const bookingPath = '/services/' + (offer?.id ?? offerId) + '/book'
  const servicePath = typeof state?.servicePath === 'string' && /^\/services(\?|$)/.test(state.servicePath) ? state.servicePath : '/services'

  return (
    <div className="site-wrap site-section">
      <Link className="site-text-link" to={servicePath}><AdminIcon name="back" size={17} /> {t('Browse services')}</Link>
      {query.status === 'loading' && <p className="site-feedback" role="status">{t('Loading offer.')}</p>}
      {query.httpStatus === 404 && <div className="site-page-heading"><h1>{t('Offer unavailable')}</h1><p>{t('Browse services to find another offer.')}</p></div>}
      {query.status === 'error' && query.httpStatus !== 404 && (
        <div className="site-feedback"><p role="alert">{t('Could not load this offer.')}</p><button className="site-button" onClick={query.retry}>{t('Try again')}</button></div>
      )}
      {offer && (
        <article className="site-offer-detail">
          <img src={offer.image_url || serviceImage(offer.category)} alt="" />
          <div>
            <span className="site-tag" dir="auto">{offer.category}</span>
            <h1 dir="auto">{offer.name}</h1>
            <p dir="auto">{offer.description}</p>
            <dl className="site-offer-facts">
              <div><dt>{t('Technician')}</dt><dd dir="auto"><Link className="site-text-link" to={offer.technician_url}>{offer.technician}</Link></dd></div>
              <div><dt>{t('Offer price')}</dt><dd><bdi>{offer.price} {t("JOD")}</bdi></dd></div>
              <div><dt>{t('Duration')}</dt><dd><bdi>{offer.duration_minutes} {t("min")}</bdi></dd></div>
              <div><dt>{t('Coverage')}</dt><dd><bdi>{offer.areas.length ? offer.areas.join(' · ') : t('Ask the technician')}</bdi></dd></div>
              {query.data.next_appointment && <div><dt>{t('Next available (Amman)')}</dt><dd><bdi>{query.data.next_appointment.date} · {query.data.next_appointment.time.slice(0, 5)}</bdi></dd></div>}
              {query.data.deposit_percentage !== null && <div><dt>{t('Deposit after approval')}</dt><dd><bdi>{(Number(offer.price) * query.data.deposit_percentage / 100).toFixed(2)} {t("JOD")}</bdi></dd></div>}
            </dl>
            <BookingNotice title={t('Deposit and cancellation')}>
              <p>{t('The published description explains the work offered. The demo deposit is refundable for the first 30 minutes after technician approval. If the technician cancels, the customer receives the full demo deposit.')}</p>
              <p>{t('If the technician does not respond within 15 minutes, we will notify you to choose another technician.')}</p>
            </BookingNotice>
            <div className="site-actions">
            {!checking && (!user || user.role === 'customer') && (
              <Link className="site-button" to={user ? bookingPath : '/login'} state={user ? undefined : { returnTo: bookingPath }}>
                {user ? t('Choose an appointment') : t('Sign in to book')} <AdminIcon name="bookings" size={18} />
              </Link>
            )}
            {!checking && user?.role === 'customer' && <CustomerFavoriteButton key={offer.id + ':' + query.data.saved}
              offerId={offer.id} initialSaved={query.data.saved} />}
            </div>
          </div>
        </article>
      )}
    </div>
  )
}
