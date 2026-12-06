import useSiteLanguage from './useSiteLanguage'

export default function RouteLoading({ message = 'Loading.' }) {
  const { t } = useSiteLanguage()
  return <p className="site-wrap site-feedback" role="status">{t(message)}</p>
}
