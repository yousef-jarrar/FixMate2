import { useEffect } from 'react'
import { useSelector } from 'react-redux'

export default function SiteLanguageProvider({ children }) {
  const language = useSelector(state => state.preferences.language)

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
  }, [language])

  return children
}
