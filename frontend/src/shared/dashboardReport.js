import map from './jordan-governorates.json'

const amounts = {
  ar: new Intl.NumberFormat('ar-JO', { maximumFractionDigits: 2 }),
  en: new Intl.NumberFormat('en-JO', { maximumFractionDigits: 2 }),
}

export function dashboardDate(start, offset = 0) {
  const date = new Date(start + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + offset)
  return date
}

export function seriesTotal(daily, start, days) {
  return Array.from({ length: days }, (_, day) => daily[dashboardDate(start, day).toISOString().slice(0, 10)] ?? 0)
    .reduce((total, cents) => total + cents, 0)
}

export function dashboardMoney(cents, language) {
  return (amounts[language] ?? amounts.en).format(cents / 100)
}

export function areaName(code, translate) {
  return code === 'all' ? translate('All governorates') : translate(map.regions[code]?.name ?? 'Unassigned')
}

export function totals(daily, start, days) {
  const step = days / (days === 7 ? 7 : 6)
  return Array.from({ length:days / step }, (_, i) => seriesTotal(daily, dashboardDate(start, i * step).toISOString().slice(0,10), step))
}
