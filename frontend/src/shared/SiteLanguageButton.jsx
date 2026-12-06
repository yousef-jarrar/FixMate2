import useSiteLanguage from './useSiteLanguage'
import AdminIcon from '../admin/shared/AdminIcon'

export default function SiteLanguageButton({ className, iconOnly = false }) {
  const { language, toggle } = useSiteLanguage()
  const label = language === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'
  return <button type="button" className={className} onClick={toggle} aria-label={label} title={label}>
    {iconOnly ? <AdminIcon name="language" /> : language === 'ar' ? 'EN' : 'عربي'}
  </button>
}
