import { Link } from 'react-router-dom'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import AdminIcon from '../admin/shared/AdminIcon'
import staticImage from '../shared/staticImage'
import siteStyles from './site.module.css'
import styles from './join-technician.module.css'

const steps = [
  ['users', 'Create an account', 'Use your contact details to create an account.'],
  ['applications', 'Submit your technician application', 'Add your trade, service area, and required work documents.'],
  ['requests', 'Wait for review', 'Once approved, open your technician workspace to publish services and set your availability.'],
]

export default function JoinTechnicianPage() {
  const { t, language } = useSiteLanguage()
  const { user, checking } = useAuth()
  const applicationPath = '/technician-application'

  const numbers = new Intl.NumberFormat(language, { minimumIntegerDigits: 2 })

  return <div className={[siteStyles['site-wrap'], styles.page].join(' ')}>
    <header className={styles.hero}>
      <div className={styles.copy}>
        <h1>{t('Join as a technician')}</h1>
        <p>{t('Offer home maintenance services and manage visits through Tekram.')}</p>
        {!checking && <div className={styles.actions}>
          {user?.role === 'vendor' ? <Link to="/vendor">{t('My workspace')} <AdminIcon name="next" size={18} /></Link>
            : user?.role === 'customer' ? <Link to={applicationPath}>{t('Technician application')} <AdminIcon name="next" size={18} /></Link>
              : !user && <>
                <Link to="/register" state={{ returnTo: applicationPath }}>{t('Create account')} <AdminIcon name="next" size={18} /></Link>
                <Link to="/login" state={{ returnTo: applicationPath }}>{t('Sign in')}</Link>
              </>}
        </div>}
      </div>
      <div className={styles.photo}>
        <img src={staticImage('/fixmate/hero-amman.webp')} alt="" fetchPriority="high" />
      </div>
    </header>
    <section className={styles.steps}>
      <h2>{t('How to join')}</h2>
      <ol role="list">
        {steps.map(([icon, title, description], index) => <li key={title}>
          <div className={styles.stepTop} aria-hidden="true">
            <AdminIcon name={icon} size={22} />
            <span>{numbers.format(index + 1)}</span>
          </div>
          <h3>{t(title)}</h3>
          <p>{t(description)}</p>
        </li>)}
      </ol>
    </section>
  </div>
}
