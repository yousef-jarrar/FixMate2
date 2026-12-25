import quickRepairStyles from '../customer/quick-repair.module.css'
import homeMaintenanceHouseStyles from './home-maintenance-house.module.css'
import siteStyles from './site.module.css'
import techniciansStyles from './technicians.module.css'
import useSiteLanguage from '../shared/useSiteLanguage'
import { Link, useLocation, useOutletContext } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useAuth from '../useAuth'
import HomeMaintenanceHouse from './HomeMaintenanceHouse'
import HomeDiagnosis from './HomeDiagnosis'
import HomeTechnicians from './HomeTechnicians'
import NearViewportImage from './NearViewportImage'
import staticImage from '../shared/staticImage'
import HomeTour from './HomeTour'
import { homeQuestions } from './siteQuestions'
import homeSectionsStyles from './home-sections.module.css'

const steps = [
  ['services', 'Choose an offer', 'Review the service, price, and technician reviews.'],
  ['bookings', 'Choose a time', 'Send your request from the calendar and wait for the technician to accept.'],
  ['check', 'Confirm the booking', 'Pay the deposit after approval and track the booking from your account.'],
]

export default function HomePage() {
  const { t, language } = useSiteLanguage()
  const { state } = useLocation()
  const { user, checking } = useAuth()
  const home = useOutletContext()
  const categories = home.data?.categories ?? []
  const technicians = home.data?.technicians ?? []

  return (
    <>
      <HomeTour resume={state?.resume} />
      <section className={`${siteStyles['site-wrap']} ${siteStyles['site-section']} ${homeMaintenanceHouseStyles['site-home-categories']} ${homeSectionsStyles['site-home-categories']} ${siteStyles['site-home-categories']}`} aria-labelledby="site-categories">
        <div className={`${quickRepairStyles['site-section-heading']} ${homeMaintenanceHouseStyles['site-section-heading']} ${siteStyles['site-section-heading']}`}>
          <h2 id="site-categories">{t('Choose the type of maintenance')}</h2>
          <Link className={`${siteStyles['site-button']} ${homeMaintenanceHouseStyles['home-maintenance-all']}`} data-site-button="" to="/categories">{t('See all categories')} <AdminIcon name="next" size={17} /></Link>
        </div>
        {home.status === 'loading' && <p role="status">{t('Loading categories.')}</p>}
        {home.status === 'error' && <p role="status">{t('Categories are temporarily unavailable.')}</p>}
        {home.status === 'ready' && categories.length === 0 && <p>{t('No categories are available yet.')} <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to="/contact">{t('Contact support')}</Link></p>}
        {categories.length > 0 && <HomeMaintenanceHouse categories={categories} />}
      </section>
      <HomeDiagnosis />
      <section className={`${siteStyles['site-wrap']} ${siteStyles['site-section']} ${homeSectionsStyles['site-home-urgent']}`} aria-labelledby="site-home-urgent-title">
        <div className={homeSectionsStyles['site-home-urgent-card']}>
          <div className={homeSectionsStyles['site-home-urgent-copy']}>
            <span className={homeSectionsStyles['site-home-urgent-icon']}><AdminIcon name="tool" size={24} /></span>
            <h2 id="site-home-urgent-title">{t('Need a technician today?')}</h2>
            <p>{t('Choose a service and pin the visit location. Your request goes to available technicians who cover your area.')}</p>
            <Link className={siteStyles['site-button']} data-site-button="" to="/nearby">{t('Request a quick repair')} <AdminIcon name="next" size={17} /></Link>
          </div>
          <div className={homeSectionsStyles['site-home-urgent-media']}>
            <NearViewportImage src={staticImage('/fixmate/hero-repair-960.webp')}
              srcSet={`${staticImage('/fixmate/hero-repair-480.webp')} 480w, ${staticImage('/fixmate/hero-repair-960.webp')} 960w`}
              sizes="(max-width: 760px) 100vw, 580px" width={960} height={720} />
          </div>
        </div>
      </section>
      {technicians.length > 0 && <HomeTechnicians technicians={technicians} />}
      <section className={homeSectionsStyles['site-booking-steps']} id="how-it-works">
        <div className={`${siteStyles['site-wrap']} ${siteStyles['site-section']}`}><h2>{t('How do you book a visit?')}</h2>
          <ol role="list">{steps.map(([icon, title, description], index) => <li key={title}>
            <span className={homeSectionsStyles['site-booking-step-icon']}><AdminIcon name={icon} size={24} /></span>
            <span className={homeSectionsStyles['site-booking-step-number']} aria-hidden="true">{new Intl.NumberFormat(language === 'ar' ? 'ar-JO' : 'en-JO').format(index + 1)}</span>
            <h3>{t(title)}</h3><p>{t(description)}</p>
          </li>)}</ol>
        </div>
      </section>
      <section className={`${siteStyles['site-wrap']} ${siteStyles['site-section']} ${homeSectionsStyles['site-home-faq']}`}>
        <h2>{t('Frequently asked questions')}</h2>
        <div className={`${homeSectionsStyles['site-faq']} ${siteStyles['site-faq']}`}>{homeQuestions.map(([question, answer]) => <details key={question} name="home-booking-faq">
          <summary>{t(question)} <AdminIcon name="plus" size={18} /></summary><p>{t(answer)}</p>
        </details>)}
          {!checking && (!user || user.role === 'customer') && <div className={homeSectionsStyles['site-home-join']}><strong>{t('Do you work in maintenance?')}</strong><Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to="/become-vendor">{t('Apply to join')} <AdminIcon name="next" size={17} /></Link></div>}
        </div>
      </section>
    </>
  )
}
