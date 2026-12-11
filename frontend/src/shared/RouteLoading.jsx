import useSiteLanguage from './useSiteLanguage'
import siteStyles from '../site/site.module.css'

export default function RouteLoading({ message = 'Loading.' }) {
  const { t } = useSiteLanguage()
  return <p className={`${siteStyles['site-wrap']} ${siteStyles['site-feedback']}`} role="status">{t(message)}</p>
}
