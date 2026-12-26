import { getAdminLanguage } from '../adminLocale'

const currencies = Object.fromEntries(['ar', 'en'].map(language => [language, new Intl.NumberFormat(language + '-JO', {
  style: 'currency', currency: 'JOD', currencyDisplay: language === 'ar' ? 'symbol' : 'code',
  minimumFractionDigits: 2, maximumFractionDigits: 2,
})]))
const dates = Object.fromEntries(['ar', 'en'].map(language => [language, {
  date: new Intl.DateTimeFormat(language + '-JO', { dateStyle: 'medium', timeZone: 'UTC' }),
  localDate: new Intl.DateTimeFormat(language + '-JO', { dateStyle: 'medium', timeZone: 'Asia/Amman' }),
  dateTime: new Intl.DateTimeFormat(language + '-JO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Amman' }),
}]))

export function amount(value) {
  return value == null ? '-' : currencies[getAdminLanguage()].format(value)
}

export function adminDate(value, { hideTime = false } = {}) {
  if (!value) return '–'
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value)
  const databaseDate = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(value)
  const date = new Date(databaseDate ? value.replace(' ', 'T') + 'Z' : value)
  if (!Number.isFinite(date.getTime())) return value

  return dates[getAdminLanguage()][dateOnly ? 'date' : hideTime ? 'localDate' : 'dateTime'].format(date)
}

export function label(value) {
  if (!value) return '-'
  if (value === 'vendor') return 'Technician'
  const text = value.replaceAll('_', ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function recordLink(path, search) {
  return { pathname: path, search }
}
