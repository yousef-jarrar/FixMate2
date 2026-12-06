import { useEffect, useState } from 'react'
import { AdminLocale } from '../admin/adminLocale'
import { SiteLanguageContext } from './useSiteLanguage'

const languageKey = 'fixmate-site-language'

export default function SiteLanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => localStorage.getItem(languageKey) === 'en' ? 'en' : 'ar')

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
  }, [language])

  function toggle() {
    const next = language === 'ar' ? 'en' : 'ar'
    localStorage.setItem(languageKey, next)
    setLanguage(next)
  }

  return <SiteLanguageContext value={{ language, toggle }}>
    <AdminLocale value={language}>{children}</AdminLocale>
  </SiteLanguageContext>
}
