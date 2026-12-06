import { Link } from 'react-router-dom'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'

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
    <header className="site-catalog-hero">
      <div className="site-wrap">
        <h1>{t('Join as a technician')}</h1>
        <p>{t('Offer home maintenance services and manage visits through FixMate.')}</p>
      </div>
    </header>
    <section className="site-wrap site-section">
      <h2>{t('How to join')}</h2>
      <ol className="site-step-grid">
        {steps.map(([title, description]) => <li key={title}><h3>{t(title)}</h3><p>{t(description)}</p></li>)}
      </ol>
      {!checking && <div className="site-actions">
        {user?.role === 'vendor' ? <Link className="site-button" to="/vendor">{t('My workspace')}</Link>
          : user?.role === 'customer' ? <Link className="site-button" to={applicationPath}>{t('Technician application')}</Link>
            : !user && <>
              <Link className="site-button" to="/register" state={{ returnTo: applicationPath }}>{t('Create account')}</Link>
              <Link className="site-text-link" to="/login" state={{ returnTo: applicationPath }}>{t('Sign in')}</Link>
            </>}
      </div>}
    </section>
  </>
}
