const filterKeys = ['q', 'status', 'from', 'to']

export function selectedBookingFilters(source) {
  const selected = new URLSearchParams()
  for (const key of filterKeys) {
    const value = source.get(key)?.trim()
    if (value) selected.set(key, value)
  }
  return selected
}
