import useSiteLanguage from '../shared/useSiteLanguage'
import styles from './visit-calendar.module.css'

export default function VisitCalendar({ first, last, selected, dates, onSelect, disabled }) {
  const { language } = useSiteLanguage()
  const ar = language === 'ar'
  const locale = language + '-JO'
  const available = new Set(dates)
  const day = new Date(first + 'T00:00:00Z')
  const offset = day.getUTCDay()
  const months = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' })
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  const label = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' })
  const days = []
  const end = new Date(last + 'T00:00:00Z')
  for (; day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
    const iso = day.toISOString().slice(0, 10)
    const open = available.has(iso)
    const status = open ? (ar ? 'متاح' : 'Available') : (ar ? 'غير متاح' : 'Unavailable')
    days.push(<button type="button" key={iso} style={iso === first ? { gridColumnStart: offset + 1 } : undefined}
      data-open={open} aria-label={label.format(day) + ' · ' + status} title={status}
      aria-pressed={selected === iso} disabled={disabled || !open} onClick={() => onSelect(iso)}>
      <b>{day.getUTCDate().toLocaleString(locale)}</b>
      {(day.getUTCDate() === 1 || iso === first) && <small>{months.format(day)}</small>}
    </button>)
  }
  return <div className={styles.calendar}>
    <div className={styles.legend}><strong>{ar ? 'مواعيد الزيارة' : 'Visit calendar'}</strong>
      <span>{ar ? 'متاح' : 'Available'}</span><span>{ar ? 'غير متاح' : 'Unavailable'}</span>
    </div>
    <div className={styles.days}>
      {Array.from({ length: 7 }, (_, i) => <span key={i}>{weekday.format(Date.UTC(2025, 5, 1 + i))}</span>)}
      {days}
    </div>
  </div>
}
