import useSiteLanguage from './useSiteLanguage'

export default function useRatingScore() {
  const { language } = useSiteLanguage()
  const number = new Intl.NumberFormat(language === 'ar' ? 'ar-JO' : 'en-JO', { maximumFractionDigits: 1 })

  return rating => number.format(rating) + ' / ' + number.format(5)
}
