import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import CustomerFavoriteButton from '../customer/CustomerFavoriteButton'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import useRatingScore from '../shared/useRatingScore'
import serviceImage from './serviceImages'

export default function SiteOfferCard({ offer, saved, servicePath, onSavedChange }) {
  const { t } = useSiteLanguage()
  const ratingScore = useRatingScore()
  const { user, checking } = useAuth()
  const path = '/services/' + offer.id

  return <article className="site-offer">
    <div className="site-offer-media">
      <img src={offer.image_url || serviceImage(offer.category)} alt="" loading="lazy" />
      <span className="site-tag" dir="auto">{offer.category}</span>
      {!checking && (user?.role === 'customer' ? <CustomerFavoriteButton offerId={offer.id} initialSaved={saved} compact onSavedChange={onSavedChange} />
        : !user && <Link className="site-favorite-toggle" to="/login" state={{ returnTo: path }} aria-label={t('Sign in to save this offer')} title={t('Sign in to save this offer')}>
          <AdminIcon name="heart" size={17} />
        </Link>)}
    </div>
    <div className="site-offer-body">
      <h2 dir="auto">{offer.name}</h2>
      <Link className="site-person" to={offer.technician_url}><AdminIcon name="users" size={16} /><bdi>{offer.technician}</bdi></Link>
      {offer.rating != null && <span className="site-offer-rating" aria-label={t('Rating')}><AdminIcon name="reviews" size={16} /><bdi dir="ltr">{ratingScore(offer.rating)}</bdi></span>}
      {offer.description && <p className="site-offer-excerpt" dir="auto">{offer.description}</p>}
      <div className="site-offer-footer">
        <p><strong><bdi>{offer.price} {t('JOD')}</bdi></strong><br /><bdi>{offer.duration_minutes} {t('min')}</bdi></p>
        <Link className="site-offer-button" to={path} state={{ servicePath }}>{t('View offer')}</Link>
      </div>
    </div>
  </article>
}
