import DiagnosisPanel from './DiagnosisPanel'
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

export default function HomeDiagnosis({ standalone = false }) {
  const { t } = useSiteLanguage()
  const { user, checking } = useAuth()
  if (!standalone) {
    const loading = <p role="status">{t('Loading.')}</p>
    return <section id="fixmate-diagnosis" className={[siteStyles['site-wrap'], diagnosisStyles['home-section']].join(' ')} aria-label={t('Smart diagnosis')}>
      {!checking && user?.role === 'customer' ? <Suspense fallback={loading}><DiagnosisPage home /></Suspense> :
        <DiagnosisPanel>
          {checking ? loading : user ? <p>{t('This tool is available to customers.')}</p> :
            <div className={siteStyles['site-home-actions']}>
              <Link className={siteStyles['site-button']} data-site-button="" to="/login" state={{ returnTo: '/diagnosis' }}>{t('Sign in to diagnose')}</Link>
              <Link to="/register">{t('Create account')}</Link>
            </div>}
        </DiagnosisPanel>}
    </section>
  }

  return <section className={diagnosisStyles['diagnosis-section']} id="fixmate-diagnosis" aria-labelledby="diagnosis-title">
    <div className={[siteStyles['site-wrap'], siteStyles['site-section'], diagnosisStyles['diagnosis-layout']].join(' ')}>
      <header className={diagnosisStyles['diagnosis-intro']}>
        <p className={diagnosisStyles['diagnosis-kicker']}><AdminIcon name="sparkles" size={17} /> {t('Tekram diagnosis')}</p>
        <h1 id="diagnosis-title">{t('Not sure which technician you need?')}</h1>
        <p>{t('Describe the issue or upload a photo. Estimates are approximate.')}</p>
        <ul className={diagnosisStyles['diagnosis-benefits']}>{facts.map(([icon, label, description]) => <li key={label}>
          <span className={diagnosisStyles['diagnosis-icon']}><AdminIcon name={icon} /></span>
          <div><strong>{t(label)}</strong><p>{t(description)}</p></div>
        </li>)}</ul>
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
    </div>
  </section>
}
