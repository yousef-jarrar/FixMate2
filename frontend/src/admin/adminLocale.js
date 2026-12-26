import { useSelector } from 'react-redux'
export { getSavedLanguage as getAdminLanguage } from '../store/preferencesSlice'
import arabic from './adminArabic.json'
import siteArabic from '../shared/siteArabic.json'

export function useAdminLocale() {
  const language = useSelector(state => state.preferences.language)

  function t(text, values = {}) {
    const translated = language === 'ar' ? (arabic[text] ?? siteArabic[text] ?? text) : text
    return translated.replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token)
  }

  return { language, t }
}
