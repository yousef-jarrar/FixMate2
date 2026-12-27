import OfferPreview from './OfferPreview'
import preview from './preview.module.css'
import { openOffer } from '../shared/interactions'
import { Link, useNavigate } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import CustomerFavoriteButton from '../customer/CustomerFavoriteButton'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import useRatingScore from '../shared/useRatingScore'
import serviceImage from './serviceImages'
import catalogStyles from './catalog.module.css'
import siteStyles from './site.module.css'

export default function SiteOfferCard({ offer, saved, servicePath }) {
  const navigate = useNavigate()
  const { t, language } = useSiteLanguage()
  const ratingScore = useRatingScore()
  const { user, checking } = useAuth()
  const path = '/services/' + offer.id

  return <article data-tilt="" className={`${catalogStyles['site-offer']} ${siteStyles['site-offer']}`}>
    <div className={`${catalogStyles['site-offer-media']} ${siteStyles['site-offer-media']}`}>
      <img src={offer.image_url || serviceImage(offer.category)} alt="" loading="lazy" />
      <span className={`${catalogStyles['site-tag']} ${siteStyles['site-tag']}`} dir="auto">{offer.category}</span>
      <OfferPreview offer={offer} image={offer.image_url || serviceImage(offer.category)} servicePath={servicePath} />
      {offer.available_today && <div className={preview.badges}><span className={preview.today}>{language === 'ar' ? 'متاح اليوم' : 'Available today'}</span></div>}
      {!checking && (user?.role === 'customer' ? <CustomerFavoriteButton offerId={offer.id} initialSaved={saved} compact />
        : !user && <Link className={siteStyles['site-favorite-toggle']} to="/login" state={{ returnTo: path }} aria-label={t('Sign in to save this offer')} title={t('Sign in to save this offer')}>
          <AdminIcon name="heart" size={17} />
        </Link>)}
    </div>
    <div className={`${catalogStyles['site-offer-body']} ${siteStyles['site-offer-body']}`}>
      <h2 dir="auto">{offer.name}</h2>
      <Link className={siteStyles['site-person']} to={offer.technician_url}><AdminIcon name="users" size={16} /><bdi>{offer.technician}</bdi></Link>
      {offer.rating != null && <span className={siteStyles['site-offer-rating']} aria-label={t('Rating')}><AdminIcon name="reviews" size={16} /><bdi dir="ltr">{ratingScore(offer.rating)}</bdi></span>}
      {offer.description && <p className={`${catalogStyles['site-offer-excerpt']} ${siteStyles['site-offer-excerpt']}`} dir="auto">{offer.description}</p>}
      <div className={`${catalogStyles['site-offer-footer']} ${siteStyles['site-offer-footer']}`}>
        <p><strong><bdi>{offer.price} {t('JOD')}</bdi></strong><br /><bdi>{offer.duration_minutes} {t('min')}</bdi></p>
        <Link className={`${catalogStyles['site-offer-button']} ${siteStyles['site-offer-button']}`} to={path} onClick={event => openOffer(event, navigate, path, { servicePath }, offer.id)} state={{ servicePath }}>{t('View offer')}{servicePath && <AdminIcon name="next" size={16} />}</Link>
      </div>
    </div>
  </article>
}
