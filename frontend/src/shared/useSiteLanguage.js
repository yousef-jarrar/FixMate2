import { useDispatch, useSelector } from 'react-redux'
import { savePreference } from '../store/preferencesSlice'
import arabic from './siteArabic.json'
import adminArabic from '../admin/adminArabic.json'

export default function useSiteLanguage() {
  const language = useSelector(state => state.preferences.language)
  const dispatch = useDispatch()
  return {
    language,
    toggle: () => dispatch(savePreference('language', language === 'ar' ? 'en' : 'ar')),
    direction: language === 'ar' ? 'rtl' : 'ltr',
    t: text => language === 'ar' ? (arabic[text] ?? adminArabic[text] ?? text) : text,
  }
}
