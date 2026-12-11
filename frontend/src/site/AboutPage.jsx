import useSiteLanguage from '../shared/useSiteLanguage'
import { Link } from 'react-router-dom'
import staticImage from '../shared/staticImage'
import siteStyles from './site.module.css'

export default function AboutPage() {
  const { t } = useSiteLanguage()
  return (
    <section className={`${siteStyles['site-wrap']} ${siteStyles['site-section']} ${siteStyles['site-editorial']}`}>
      <div>
        <header className={siteStyles['site-page-heading']}><h1>{t('About Tekram')}</h1><p>{t('Home maintenance, one visit at a time.')}</p></header>
        <p>{t('Tekram helps households in Jordan find maintenance services, from plumbing and electrical work to general repairs. Each published offer shows the technician, price, and expected duration so you can compare before booking.')}</p>
        <p>{t('Technicians publish their services and set their working hours. Customers can request an available appointment and track the technician’s response in My bookings.')}</p>
        <Link className={siteStyles['site-button']} data-site-button="" to="/how-it-works">{t('See how it works')}</Link>
      </div>
      <img src={staticImage('src/assets/site/category-maintenance.jpg')} alt="" />
    </section>
  )
}
