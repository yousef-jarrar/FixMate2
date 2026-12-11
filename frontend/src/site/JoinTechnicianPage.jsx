import { Link } from 'react-router-dom'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import catalogStyles from './catalog.module.css'
import siteStyles from './site.module.css'
import techniciansStyles from './technicians.module.css'

const steps = [
  ['Create an account', 'Use your contact details to create an account.'],
  ['Submit your technician application', 'Add your trade, service area, and required work documents.'],
  ['Wait for review', 'Once approved, open your technician workspace to publish services and set your availability.'],
]

export default function JoinTechnicianPage() {
  const { t } = useSiteLanguage()
  const { user, checking } = useAuth()
  const applicationPath = '/technician-application'

  return <>
    <header className={`${catalogStyles['site-catalog-hero']} ${siteStyles['site-catalog-hero']}`}>
      <div className={siteStyles['site-wrap']}>
        <h1>{t('Join as a technician')}</h1>
        <p>{t('Offer home maintenance services and manage visits through Tekram.')}</p>
      </div>
    </header>
    <section className={`${siteStyles['site-wrap']} ${siteStyles['site-section']}`}>
      <h2>{t('How to join')}</h2>
      <ol className={siteStyles['site-step-grid']}>
        {steps.map(([title, description]) => <li key={title}><h3>{t(title)}</h3><p>{t(description)}</p></li>)}
      </ol>
      {!checking && <div className={siteStyles['site-actions']}>
        {user?.role === 'vendor' ? <Link className={siteStyles['site-button']} data-site-button="" to="/vendor">{t('My workspace')}</Link>
          : user?.role === 'customer' ? <Link className={siteStyles['site-button']} data-site-button="" to={applicationPath}>{t('Technician application')}</Link>
            : !user && <>
              <Link className={siteStyles['site-button']} data-site-button="" to="/register" state={{ returnTo: applicationPath }}>{t('Create account')}</Link>
              <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to="/login" state={{ returnTo: applicationPath }}>{t('Sign in')}</Link>
            </>}
      </div>}
    </section>
  </>
}
