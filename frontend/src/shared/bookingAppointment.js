const appointmentFormats = Object.fromEntries(['ar', 'en'].map(language => {
  const locale = language + '-JO'
  return [language, {
    date: new Intl.DateTimeFormat(locale, {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
    }),
    time: new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }),
  }]
}))

// The booking API returns Jordan calendar dates and local clock times.

// The API returns dates and wall-clock times in Jordan, so do not shift them to the browser timezone.
export function formatBookingAppointment(booking, language) {
  const formats = appointmentFormats[language] ?? appointmentFormats.en
  const day = new Date(booking.booking_date + 'T00:00:00Z')
  const start = new Date('2000-01-01T' + booking.start_time + 'Z')
  const end = new Date('2000-01-01T' + booking.end_time + 'Z')
  return {
    date: Number.isNaN(day.getTime()) ? '—' : formats.date.format(day),
    time: Number.isNaN(start.getTime()) ? ''
      : Number.isNaN(end.getTime()) ? formats.time.format(start) : formats.time.formatRange(start, end),
  }
}
