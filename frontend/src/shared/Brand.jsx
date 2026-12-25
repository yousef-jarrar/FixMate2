import { Link } from 'react-router-dom'
import useSiteLanguage from './useSiteLanguage'
import brandStyles from './brand.module.css'

export function BrandLockup({ size = 34 }) {
  const { t, language } = useSiteLanguage()

  return <span className={brandStyles['brand-lockup']} lang={language} style={{ '--brand-size': size + 'px' }}>
    <svg className={brandStyles['brand-symbol']} viewBox="0 0 490 320" aria-hidden="true" focusable="false">
      <use href="/tekram-mark.svg#tekram-emblem" />
    </svg>
    <span className={brandStyles['brand-wordmark']}>{t('Tekram')}</span>
  </span>
}

export default function Brand({ className, to = '/', size, onClick }) {
  return <Link className={className} to={to} onClick={onClick}><BrandLockup size={size} /></Link>
}
