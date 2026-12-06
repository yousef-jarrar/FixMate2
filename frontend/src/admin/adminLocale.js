import { createContext, useContext } from 'react'
import arabic from './adminArabic.json'
import siteArabic from '../shared/siteArabic.json'

const languageKey = 'fixmate-site-language'
export const AdminLocale = createContext('en')

export function getAdminLanguage() {
  return localStorage.getItem(languageKey) === 'en' ? 'en' : 'ar'
}

export function useAdminLocale() {
  const language = useContext(AdminLocale)

  function t(text, values = {}) {
    const translated = language === 'ar' ? (arabic[text] ?? siteArabic[text] ?? text) : text
    return translated.replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token)
  }

  return { language, t }
}
