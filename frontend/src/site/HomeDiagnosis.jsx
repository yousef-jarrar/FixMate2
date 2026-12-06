import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import AdminIcon from '../admin/shared/AdminIcon'
import './diagnosis.css'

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
  return <section className={standalone ? 'diagnosis-section' : 'diagnosis-section diagnosis-home'} id="fixmate-diagnosis" aria-labelledby="diagnosis-title">
    <div className="site-wrap site-section diagnosis-layout">
      <header className="diagnosis-intro">
        <p className="diagnosis-kicker"><AdminIcon name="sparkles" size={17} /> {t('FixMate diagnosis')}</p>
        <Heading id="diagnosis-title">{t('Not sure which technician you need?')}</Heading>
        <p>{t('Describe the issue or upload a photo. Estimates are approximate.')}</p>
        {standalone ? <ul className="diagnosis-benefits">{facts.map(([icon, label, description]) => <li key={label}>
          <span className="diagnosis-icon"><AdminIcon name={icon} /></span>
          <div><strong>{t(label)}</strong><p>{t(description)}</p></div>
        </li>)}</ul> : null}
      </header>
      {checking ? <p className="diagnosis-card" role="status">{t('Checking your session.')}</p> : user?.role === 'customer' ? (
        <Suspense fallback={<p className="diagnosis-card" role="status">{t('Loading.')}</p>}><DiagnosisPage /></Suspense>
      ) : <div className="diagnosis-card diagnosis-guest">
          <span className="diagnosis-icon"><AdminIcon name="users" /></span>
          <h3>{t('Start diagnosis from your account')}</h3>
          <p>{t(user ? 'This tool is available to customers.' : 'Sign in as a customer to continue.')}</p>
          {!user && <div className="site-home-actions">
            <Link className="site-button" to="/login" state={{ returnTo: '/diagnosis' }}>{t('Sign in to diagnose')}</Link>
            <Link className="site-text-link" to="/register" state={{ returnTo: '/diagnosis' }}>{t('Create account')}</Link>
          </div>}
      </div>}
      {!standalone && <ol className="diagnosis-home-steps" role="list">{steps.map(([icon, label], index) => <li key={label}>
        <span className="diagnosis-icon"><AdminIcon name={icon} size={20} /></span>
        <bdi className="diagnosis-step-number" aria-hidden="true">{stepNumber.format(index + 1)}</bdi>
        <span>{t(label)}</span>
      </li>)}</ol>}
    </div>
  </section>
}
