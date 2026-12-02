const currency = new Intl.NumberFormat('en-JO', {
  style: 'currency',
  currency: 'JOD',
  currencyDisplay: 'code',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function amount(value) {
  return value == null ? '-' : currency.format(value)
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
