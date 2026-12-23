import accountEntryStyles from '../account/account-entry.module.css'
import { Link } from 'react-router-dom'
import useSiteLanguage from './useSiteLanguage'
import brandStyles from './brand.module.css'

export function BrandLockup({ size = 34 }) {
  const { t, language, direction } = useSiteLanguage()

  return <span className={brandStyles['brand-lockup']} lang={language} dir={direction}>
    <img className={`${accountEntryStyles['brand-symbol']} ${brandStyles['brand-symbol']}`} src="/tekram-mark.svg" width={size} height={size} alt="" />
    {language === 'ar'
      ? <span className={brandStyles['brand-wordmark']}>{t('Tekram')}</span>
      : <span className={brandStyles['brand-wordmark-image']} role="img" aria-label={t('Tekram')} />}
  </span>
}

export default function Brand({ className, to = '/', size, onClick }) {
  return <Link className={className} to={to} onClick={onClick}><BrandLockup size={size} /></Link>
}
