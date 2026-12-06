import { createContext, useContext } from 'react'
import arabic from './siteArabic.json'
import adminArabic from '../admin/adminArabic.json'

export const SiteLanguageContext = createContext(null)

export default function useSiteLanguage() {
  const { language, toggle } = useContext(SiteLanguageContext)
  return {
    language,
    toggle,
    direction: language === 'ar' ? 'rtl' : 'ltr',
    t: text => language === 'ar' ? (arabic[text] ?? adminArabic[text] ?? text) : text,
  }
}
