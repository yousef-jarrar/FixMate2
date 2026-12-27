import BookingNotice from '../shared/BookingNotice'
import useSiteLanguage from '../shared/useSiteLanguage'
import { formatBookingAppointment } from '../shared/bookingAppointment'
import { Link, useLocation, useParams } from 'react-router-dom'
import { bookingUrls } from '../api/bookings'
import useAdminQuery from '../admin/useAdminQuery'
import AdminIcon from '../admin/shared/AdminIcon'
import useAuth from '../useAuth'
import CustomerFavoriteButton from '../customer/CustomerFavoriteButton'
import serviceImage from './serviceImages'
import catalogStyles from './catalog.module.css'
import siteStyles from './site.module.css'
import techniciansStyles from './technicians.module.css'

export default function SiteOfferPage() {
  const { t, language } = useSiteLanguage()
  const { offerId } = useParams()
  const { state } = useLocation()
  const { user, checking, expireSession } = useAuth()
  const query = useAdminQuery(bookingUrls.publicOffer(offerId), expireSession)
  const offer = query.data?.data
  const next = query.data?.next_appointment
  const appointment = next && formatBookingAppointment({ booking_date: next.date, start_time: next.time }, language)
  const bookingPath = '/services/' + (offer?.id ?? offerId) + '/book'
  const canBook = !checking && (!user || user.role === 'customer')
  const servicePath = typeof state?.servicePath === 'string' && /^\/services(\?|$)/.test(state.servicePath) ? state.servicePath : '/services'

  return (
    <div className={`${siteStyles['site-wrap']} ${siteStyles['site-section']} ${siteStyles['site-offer-page']}`}>
      <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to={servicePath}><AdminIcon name="back" size={17} /> {t('Browse services')}</Link>
      {query.status === 'loading' && <p className={siteStyles['site-feedback']} role="status">{t('Loading offer.')}</p>}
      {query.httpStatus === 404 && <div className={siteStyles['site-page-heading']}><h1>{t('Offer unavailable')}</h1><p>{t('Browse services to find another offer.')}</p></div>}
      {query.status === 'error' && query.httpStatus !== 404 && (
        <div className={siteStyles['site-feedback']}><p role="alert">{t('Could not load this offer.')}</p><button className={siteStyles['site-button']} data-site-button="" onClick={query.retry}>{t('Try again')}</button></div>
      )}
      {offer && (
        <article className={siteStyles['site-offer-detail']}>
          <div className={siteStyles['site-offer-photo']}>
            <img data-offer-image={offer.id} src={offer.image_url || serviceImage(offer.category)} alt="" />
          </div>
          <div className={siteStyles['site-offer-overview']}>
            <span className={`${catalogStyles['site-tag']} ${siteStyles['site-tag']}`} dir="auto">{offer.category}</span>
            <h1 dir="auto">{offer.name}</h1>
            <p dir="auto">{offer.description}</p>
            <dl className={siteStyles['site-offer-facts']}>
              <div><dt>{t('Technician')}</dt><dd dir="auto"><Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to={offer.technician_url}>{offer.technician}</Link></dd></div>
              <div><dt>{t('Offer price')}</dt><dd><bdi>{offer.price} {t("JOD")}</bdi></dd></div>
              <div><dt>{t('Duration')}</dt><dd><bdi>{offer.duration_minutes} {t("min")}</bdi></dd></div>
              <div className={siteStyles['site-offer-coverage']}><dt>{t('Coverage')}</dt><dd><bdi>{offer.areas.length ? offer.areas.join(' · ') : t('Ask the technician')}</bdi></dd></div>
              {appointment && <div className={siteStyles['site-offer-appointment']}><dt>{t('Next available (Amman)')}</dt>
                <dd><time dateTime={next.date + 'T' + next.time}>
                  <bdi>{appointment.date}</bdi><bdi>{appointment.time}</bdi>
                </time></dd>
              </div>}
              {query.data.deposit_percentage !== null && <div className={siteStyles['site-offer-deposit']}><dt>{t('Deposit after approval')}</dt><dd><bdi>{(Number(offer.price) * query.data.deposit_percentage / 100).toFixed(2)} {t("JOD")}</bdi></dd></div>}
            </dl>
          </div>
          <footer className={siteStyles['site-offer-reservation']}>
            <BookingNotice title={t('Deposit and cancellation')}>
              <p>{t('The published description explains the work offered. The demo deposit is refundable for the first 30 minutes after technician approval. If the technician cancels, the customer receives the full demo deposit.')}</p>
              <p>{t('If the technician does not respond within 15 minutes, we will notify you to choose another technician.')}</p>
            </BookingNotice>
            {canBook && <div className={siteStyles['site-actions']}>
              <Link className={siteStyles['site-button']} data-site-button="" to={user ? bookingPath : '/login'} state={user ? undefined : { returnTo: bookingPath }}>
                {user ? t('Choose a visit day') : t('Sign in to book')} <AdminIcon name="bookings" size={18} />
              </Link>
              {user && <CustomerFavoriteButton key={offer.id + ':' + query.data.saved}
                offerId={offer.id} initialSaved={query.data.saved} />}
            </div>}
          </footer>
        </article>
      )}
    </div>
  )
}
