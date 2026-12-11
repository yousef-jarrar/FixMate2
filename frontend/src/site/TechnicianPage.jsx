import siteStyles from './site.module.css'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useAdminQuery from '../admin/useAdminQuery'
import RecordPagination from '../shared/RecordPagination'
import useSiteLanguage from '../shared/useSiteLanguage'
import useRatingScore from '../shared/useRatingScore'
import useAuth from '../useAuth'
import TechnicianPhoto from './TechnicianPhoto'
import techniciansStyles from './technicians.module.css'

export default function TechnicianPage() {
  const { t, language } = useSiteLanguage()
  const ratingScore = useRatingScore()
  const { technicianId } = useParams()
  const [params, setParams] = useSearchParams()
  const { expireSession } = useAuth()
  const query = useAdminQuery('/api/site/technicians/' + encodeURIComponent(technicianId) + '?' + params, expireSession)
  const profile = query.data
  const locale = language === 'ar' ? 'ar-JO' : 'en-JO'
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'JOD', minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })

  function changePage(page) {
    const next = new URLSearchParams(params)
    next.set('page', page)
    setParams(next)
  }

  return <div className={`${siteStyles['site-wrap']} ${siteStyles['site-section']} ${techniciansStyles['technician-profile']}`}>
    <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to="/technicians">{t('Browse technicians')}</Link>
    {query.status === 'loading' && <p role="status">{t('Loading technician profile.')}</p>}
    {query.status === 'error' && <p role="alert">{query.httpStatus === 404 ? t('This profile is unavailable.') : t('Could not load the profile.')}</p>}
    {profile && <>
      <header className={techniciansStyles['technician-profile-hero']}>
        <TechnicianPhoto technician={profile} className={techniciansStyles['profile-portrait']} />
        <div>
          {profile.trade && <p className={techniciansStyles['technician-trade']} dir="auto">{profile.trade}</p>}
          <h1 dir="auto">{profile.name}</h1>
          <div className={techniciansStyles['technician-profile-facts']}>
            {profile.location && <span><AdminIcon name="pin" size={17} /><bdi>{profile.location}</bdi></span>}
            {profile.experience_years > 0 && <span><AdminIcon name="tool" size={17} /><bdi>{number.format(profile.experience_years)}</bdi>
              {t(profile.experience_years === 1 ? 'year of experience' : 'years of experience')}</span>}
            {profile.rating !== null && <a href="#technician-reviews"><AdminIcon name="reviews" size={17} />
              <bdi dir="ltr">{ratingScore(profile.rating)}</bdi> · {number.format(profile.reviews.total)} {t('verified reviews')}</a>}
          </div>
        </div>
        <a className={siteStyles['site-button']} data-site-button="" href="#technician-services">{t('View services')} <AdminIcon name="services" size={17} /></a>
      </header>
      <nav className={techniciansStyles['technician-profile-navigation']} aria-label={t('Technician profile sections')}>
        <a href="#technician-services"><AdminIcon name="services" size={18} />{t('Services')}</a>
        <a href="#technician-work"><AdminIcon name="image" size={18} />{t('Work samples')}</a>
        <a href="#technician-reviews"><AdminIcon name="reviews" size={18} />{t('Verified reviews')}</a>
      </nav>
      {(profile.bio || profile.areas.length > 0) && <div className={techniciansStyles['technician-profile-overview']}>
          {profile.bio && <section className={techniciansStyles['technician-profile-panel']}>
            <h2>{t('About the technician')}</h2><p dir="auto">{profile.bio}</p>
          </section>}
          {profile.areas.length > 0 && <section className={techniciansStyles['technician-profile-panel']}>
            <h2><AdminIcon name="pin" size={20} />{t('Service areas')}</h2>
            <ul className={techniciansStyles['technician-area-list']}>{profile.areas.map(area => <li key={area}><bdi>{t(area)}</bdi></li>)}</ul>
          </section>}
      </div>}
      <div className={techniciansStyles['technician-profile-main']}>
          <section className={techniciansStyles['technician-profile-panel']} id="technician-services">
            <h2>{t('Services')}</h2>
            <div className={techniciansStyles['technician-profile-offers']}>{profile.offers.map(offer => <article key={offer.id}>
              <p className={techniciansStyles['technician-trade']} dir="auto">{offer.category}</p>
              <h3 dir="auto">{offer.name}</h3>
              {offer.description && <p className={techniciansStyles['technician-offer-description']} dir="auto">{offer.description}</p>}
              <div className={techniciansStyles['technician-offer-meta']}>
                <strong><bdi>{money.format(Number(offer.price))}</bdi></strong>
                <span><bdi>{number.format(offer.duration_minutes)}</bdi> {t('min')}</span>
              </div>
              <Link className={siteStyles['site-button']} data-site-button="" to={'/services/' + offer.id}>{t('View offer')}</Link>
            </article>)}</div>
          </section>
          <section className={`${techniciansStyles['technician-profile-panel']} technician-work-panel`} id="technician-work">
            <h2><AdminIcon name="image" size={22} />{t('Work samples')}</h2>
            {profile.projects.length === 0 && <p>{t('No projects have been published yet.')}</p>}
            <div className={techniciansStyles['technician-projects']}>{profile.projects.map(project => <article key={project.id} data-with-images={project.images.length > 0}>
              {project.images.length > 0 && <div className={techniciansStyles['technician-project-images']}>
                {project.images.map(image => <img key={image} src={image} alt={project.name} loading="lazy" />)}
              </div>}
              <div className={techniciansStyles['technician-project-copy']}><h3 dir="auto">{project.name}</h3>{project.description && <p dir="auto">{project.description}</p>}</div>
            </article>)}</div>
          </section>
          <section className={techniciansStyles['technician-profile-panel']} id="technician-reviews">
            <h2><AdminIcon name="reviews" size={22} />{t('Verified reviews')}</h2>
            {profile.reviews.total === 0 && <p>{t('No verified reviews yet.')}</p>}
            <div className={techniciansStyles['technician-reviews']}>{profile.reviews.data.map(review => <article key={review.id}>
              <strong><AdminIcon name="reviews" size={17} /><bdi dir="ltr">{ratingScore(review.rating)}</bdi></strong>
              {review.comment && <p dir="auto">{review.comment}</p>}
            </article>)}</div>
            <RecordPagination pagination={profile.reviews} label="Review pages" onPageChange={changePage} />
          </section>
      </div>
    </>}
  </div>
}
