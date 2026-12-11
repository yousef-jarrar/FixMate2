import useSiteLanguage from '../shared/useSiteLanguage'
import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import siteStyles from './site.module.css'
import techniciansStyles from './technicians.module.css'

const steps = [
  ['services', 'Find a service', 'Search by name or category and compare the technician, price, and expected duration.'],
  ['bookings', 'Request a visit', 'Sign in as a customer, select an available time, and enter your area and any useful visit notes.'],
  ['check', 'Track the response', 'Open My bookings to see whether the technician accepts or declines your request.'],
]

export default function HowItWorksPage() {
  const { t } = useSiteLanguage()
  return (
    <section className={`${siteStyles['site-wrap']} ${siteStyles['site-section']}`}>
      <header className={siteStyles['site-page-heading']}><h1>{t('How it works')}</h1><p>{t('Find a technician and request an appointment in three steps.')}</p></header>
      <ol className={siteStyles['site-step-grid']}>
        {steps.map(([icon, title, description]) => (
          <li key={title}><AdminIcon name={icon} size={27} /><h2>{t(title)}</h2><p>{t(description)}</p></li>
        ))}
      </ol>
      <div className={siteStyles['site-actions']}><Link className={siteStyles['site-button']} data-site-button="" to="/services">{t('Browse services')}</Link><Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to="/faq">{t('Read the FAQs')}</Link></div>
    </section>
  )
}
