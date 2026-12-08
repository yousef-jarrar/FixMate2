import { Link } from 'react-router-dom'
import useSiteLanguage from './useSiteLanguage'
import './brand.css'

export function BrandLockup({ size = 34 }) {
  const { t, language, direction } = useSiteLanguage()

  return <span className="brand-lockup" lang={language} dir={direction}>
    <img className="brand-symbol" src="/tekram-gold-mark.png" width={size} height={size} alt="" />
    <span className="brand-wordmark">{t('Tekram')}</span>
  </span>
}

export default function Brand({ className, to = '/', size, onClick }) {
  return <Link className={className} to={to} onClick={onClick}><BrandLockup size={size} /></Link>
}
