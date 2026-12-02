import { createContext, useContext } from 'react'
import arabic from './adminArabic.json'

const languageKey = 'fixmate-admin-language'
export const AdminLocale = createContext('en')

export function getAdminLanguage() {
  return localStorage.getItem(languageKey) === 'ar' ? 'ar' : 'en'
}

export function saveAdminLanguage(language) {
  localStorage.setItem(languageKey, language)
}

export function useAdminLocale() {
  const language = useContext(AdminLocale)

  function t(text, values = {}) {
    const translated = language === 'ar' ? (arabic[text] ?? text) : text
    return translated.replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token)
  }

  return { language, t }
}
