import homeSectionsStyles from './home-sections.module.css'
import siteStyles from './site.module.css'
import techniciansStyles from './technicians.module.css'
import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import AdminIcon from '../admin/shared/AdminIcon'
import diagnosisStyles from './diagnosis.module.css'

const DiagnosisPage = lazy(() => import('../customer/DiagnosisPage'))

const facts = [
  ['tool', 'Suggested solutions', 'Safe next steps for the issue.'],
  ['wallet', 'Estimated cost', 'An approximate range in Jordanian dinars.'],
  ['pin', 'Nearby technicians', 'Find technicians who cover your area.'],
]

const steps = [
  ['image', 'Describe the issue or attach a photo.'],
  ['wallet', 'Review the diagnosis and estimated cost.'],
  ['pin', 'See technicians who cover your area.'],
]

export default function HomeDiagnosis({ standalone = false }) {
  const { t, language } = useSiteLanguage()
  const { user, checking } = useAuth()
  const stepNumber = new Intl.NumberFormat(language === 'ar' ? 'ar-JO' : 'en-JO')
  const Heading = standalone ? 'h1' : 'h2'
  return <section className={standalone ? diagnosisStyles['diagnosis-section'] : `${diagnosisStyles['diagnosis-section']} ${homeSectionsStyles['diagnosis-home']}`} id="fixmate-diagnosis" aria-labelledby="diagnosis-title">
    <div className={`${siteStyles['site-wrap']} ${siteStyles['site-section']} ${diagnosisStyles['diagnosis-layout']} ${homeSectionsStyles['diagnosis-layout']}`}>
      <header className={`${diagnosisStyles['diagnosis-intro']} ${homeSectionsStyles['diagnosis-intro']}`}>
        <p className={diagnosisStyles['diagnosis-kicker']}><AdminIcon name="sparkles" size={17} /> {t('Tekram diagnosis')}</p>
        <Heading id="diagnosis-title">{t('Not sure which technician you need?')}</Heading>
        <p>{t('Describe the issue or upload a photo. Estimates are approximate.')}</p>
        {standalone ? <ul className={diagnosisStyles['diagnosis-benefits']}>{facts.map(([icon, label, description]) => <li key={label}>
          <span className={diagnosisStyles['diagnosis-icon']}><AdminIcon name={icon} /></span>
          <div><strong>{t(label)}</strong><p>{t(description)}</p></div>
        </li>)}</ul> : null}
      </header>
      {checking ? <p className={diagnosisStyles['diagnosis-card']} role="status">{t('Checking your session.')}</p> : user?.role === 'customer' ? (
        <Suspense fallback={<p className={diagnosisStyles['diagnosis-card']} role="status">{t('Loading.')}</p>}><DiagnosisPage /></Suspense>
      ) : <div className={`${diagnosisStyles['diagnosis-card']} ${diagnosisStyles['diagnosis-guest']}`}>
          <span className={diagnosisStyles['diagnosis-icon']}><AdminIcon name="users" /></span>
          <h3>{t('Start diagnosis from your account')}</h3>
          <p>{t(user ? 'This tool is available to customers.' : 'Sign in as a customer to continue.')}</p>
          {!user && <div className={siteStyles['site-home-actions']}>
            <Link className={siteStyles['site-button']} data-site-button="" to="/login" state={{ returnTo: '/diagnosis' }}>{t('Sign in to diagnose')}</Link>
            <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to="/register" state={{ returnTo: '/diagnosis' }}>{t('Create account')}</Link>
          </div>}
      </div>}
      {!standalone && <ol className={homeSectionsStyles['diagnosis-home-steps']} role="list">{steps.map(([icon, label], index) => <li key={label}>
        <span className={diagnosisStyles['diagnosis-icon']}><AdminIcon name={icon} size={20} /></span>
        <bdi className={homeSectionsStyles['diagnosis-step-number']} aria-hidden="true">{stepNumber.format(index + 1)}</bdi>
        <span>{t(label)}</span>
      </li>)}</ol>}
    </div>
  </section>
}
