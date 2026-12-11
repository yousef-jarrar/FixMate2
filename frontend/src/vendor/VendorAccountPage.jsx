import useSiteLanguage from '../shared/useSiteLanguage'
import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import VendorProfileHeader from './VendorProfileHeader'
import useVendorProfile from './useVendorProfile'
import vendorProfileStyles from './vendor-profile.module.css'

const shortcuts = [
  ['My services', '/vendor/services', 'services'],
  ['Service coverage', '/vendor/coverage', 'pin'],
  ['Portfolio', '/vendor/portfolio', 'archive'],
]

export default function VendorAccountPage() {
  const { t } = useSiteLanguage()
  const { user, query } = useVendorProfile()
  const profile = query.data?.data ?? user
  return <div className={vendorProfileStyles['technician-account']}>
    <VendorProfileHeader profile={profile} title="Technician account">
      <Link className={vendorProfileStyles['technician-account-primary']} to="/vendor/account/personal"><AdminIcon name="edit" size={18} />{t('Edit personal details')}</Link>
    </VendorProfileHeader>
    <section className={vendorProfileStyles['technician-account-panel']} aria-labelledby="technician-account-contact">
      <div className={vendorProfileStyles['technician-account-section-title']}><h2 id="technician-account-contact">{t('Personal details')}</h2></div>
      {query.status === 'loading' && <p role="status">{t('Loading account details.')}</p>}
      {query.status === 'error' && <p role="alert">{t('Could not load account details.')} <button type="button" onClick={query.retry}>{t('Try again')}</button></p>}
      <dl className={vendorProfileStyles['technician-account-facts']}>
        <div><dt>{t('Email address')}</dt><dd dir="auto">{profile.email}</dd></div>
        <div><dt>{t('Phone number')}</dt><dd dir="ltr">{profile.phone || '—'}</dd></div>
        <div><dt>{t('City')}</dt><dd dir="auto">{t(profile.location || '—')}</dd></div>
        <div><dt>{t('Area')}</dt><dd dir="auto">{t(profile.area || '—')}</dd></div>
      </dl>
    </section>
    <nav className={vendorProfileStyles['technician-account-shortcuts']} aria-label={t('Work settings')}>
      {shortcuts.map(([label, path, icon]) => <Link to={path} key={path}><span><AdminIcon name={icon} size={20} /></span>
        <strong>{t(label)}</strong><AdminIcon name="next" size={15} /></Link>)}
    </nav>
  </div>
}
