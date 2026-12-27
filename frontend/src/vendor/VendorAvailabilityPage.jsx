import adminStyles from '../admin/admin.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import { useEffect, useRef, useState } from 'react'
import AdminIcon from '../admin/shared/AdminIcon'
import AdminIconAction from '../admin/shared/AdminIconAction'
import { bookingAlert } from '../shared/bookingDialogs'
import useSiteLanguage from '../shared/useSiteLanguage'
import useVendorRecords from './useVendorRecords'
import vendorAvailabilityStyles from './vendor-availability.module.css'

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const getJordanDay = new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'Asia/Amman' })

export default function VendorAvailabilityPage() {
  const { t, language } = useSiteLanguage()
  const records = useVendorRecords('/api/vendor/availability', '?view=week')
  const { listing, saving } = records
  const [now, setNow] = useState(() => new Date())
  const today = weekdays.indexOf(getJordanDay.format(now))
  const [day, setDay] = useState(today)
  const [editor, setEditor] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [showError, setShowError] = useState(false)
  const dialog = useRef(null)
  const locale = language === 'ar' ? 'ar-JO' : 'en-JO'
  const number = new Intl.NumberFormat(locale)
  const todayLabel = new Intl.DateTimeFormat(locale, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Amman',
  }).format(now)
  const shortDay = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  const windows = listing.items ?? []
  const week = weekdays.map((name, index) => ({
    name,
    label: shortDay.format(new Date(Date.UTC(2024, 0, 7 + index))),
    periods: windows.filter(period => Number(period.day_of_week) === index),
  }))

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const element = dialog.current
    if (editor && !element.open) element.showModal()
    else if (!editor && element.open) element.close()
  }, [editor])

  function openEditor(period = null) {
    setShowError(false)
    setFeedback('')
    setEditor(period ?? { day_of_week: day })
  }

  async function save(event) {
    event.preventDefault()
    if (saving) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    setShowError(false)
    const saved = await records.change(editor.id ? 'patch' : 'post', editor.id, fields)
    if (!saved) {
      setShowError(true)
      return
    }
    setDay(Number(fields.day_of_week))
    setFeedback(editor.id ? 'Working hours updated.' : 'Working hours added.')
    setEditor(null)
  }

  async function remove(period) {
    const result = await bookingAlert({
      titleText: t('Remove this time window?'),
      text: t('Customers can no longer book new visits in this time window.'),
      showCancelButton: true,
      focusCancel: true,
      confirmButtonText: t('Remove hours'),
      cancelButtonText: t('Cancel'),
    })
    if (!result.isConfirmed) return

    setShowError(false)
    setFeedback('')
    if (await records.change('delete', period.id)) setFeedback('Working hours removed.')
    else setShowError(true)
  }

  return (
    <div className={vendorAvailabilityStyles['vendor-availability']}>
      <header data-vendor-banner="" className={vendorAvailabilityStyles['availability-heading']}>
        <span className={vendorAvailabilityStyles['availability-heading-icon']} aria-hidden="true"><AdminIcon name="bookings" size={24} /></span>
        <div className={vendorAvailabilityStyles['availability-heading-copy']}><h1>{t('Availability')}</h1><p>{t('Set when customers can book a visit.')}</p></div>
        <div className={vendorAvailabilityStyles['availability-current-date']}>
          <time dateTime={now.toISOString()}>{todayLabel}</time>
          <small>{t('Jordan time')}</small>
        </div>
      </header>

      <section className={`${adminStyles['dashboard-panel']} ${vendorAvailabilityStyles['availability-week']}`} data-dashboard-panel="" aria-labelledby="availability-week-title" aria-busy={listing.loading}>
        <div className={adminStyles['dashboard-panel-heading']} data-dashboard-panel-heading="">
          <h2 id="availability-week-title">{t('Weekly hours')}</h2>
          {listing.items && <span className={vendorAvailabilityStyles['availability-week-total']}>
            <bdi>{number.format(windows.length)}</bdi> {t('Weekly time windows')}
          </span>}
        </div>
        <div className={vendorAvailabilityStyles['availability-days']} role="group" aria-label={t('Day')}>
          {week.map(({ name, label, periods }, index) => <button
            key={name} type="button" aria-pressed={day === index} aria-current={today === index ? 'date' : undefined}
            aria-label={t(name)} data-has-hours={periods.length > 0} onClick={() => setDay(index)}>
            <span className={vendorAvailabilityStyles['availability-day-name']}>
              <strong>{label}</strong>
              {today === index && <span className={vendorAvailabilityStyles['availability-today-label']}>{t('Today')}</span>}
            </span>
            <span className={vendorAvailabilityStyles['availability-day-count']}><bdi>{listing.items ? number.format(periods.length) : '–'}</bdi></span>
          </button>)}
        </div>
      </section>

      <section className={`${adminStyles['dashboard-panel']} ${vendorAvailabilityStyles['availability-day']}`} data-dashboard-panel="" aria-labelledby="availability-day-title" aria-busy={saving || listing.loading}>
        <div className={adminStyles['dashboard-panel-heading']} data-dashboard-panel-heading="">
          <h2 id="availability-day-title">{t(week[day].name)}</h2>
          <button type="button" className={vendorAvailabilityStyles['availability-primary']} aria-haspopup="dialog" disabled={saving} onClick={() => openEditor()}>
            <AdminIcon name="plus" size={18} />{t('Add hours')}
          </button>
        </div>
        {feedback && <p className={vendorAvailabilityStyles['availability-feedback']} role="status">{t(feedback)}</p>}
        {showError && !editor && records.error && <p className={recordsStyles['admin-record-error']} role="alert">{t(records.error)}</p>}
        {listing.loading && <p className={vendorAvailabilityStyles['availability-feedback']} role="status">{t('Loading.')}</p>}
        {listing.error && <div className={vendorAvailabilityStyles['availability-feedback']}><p role="alert">{t(listing.error)}</p>
          <AdminIconAction icon="retry" label="Try again" onClick={records.reload} />
        </div>}
        {listing.items && (week[day].periods.length ? <ul className={vendorAvailabilityStyles['availability-periods']}>
          {week[day].periods.map(period => <li key={period.id}>
            <div className={vendorAvailabilityStyles['availability-period-time']}>
              <AdminIcon name="bookings" size={18} />
              <bdi dir="ltr">{period.start_time.slice(0, 5)} – {period.end_time.slice(0, 5)}</bdi>
            </div>
            <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
              <AdminIconAction icon="edit" label="Edit hours" disabled={saving} onClick={() => openEditor(period)} />
              <AdminIconAction icon="archive" label="Remove hours" danger disabled={saving} onClick={() => remove(period)} />
            </div>
          </li>)}
        </ul> : <p className={`${vendorAvailabilityStyles['availability-feedback']} ${vendorAvailabilityStyles['availability-empty']}`}>{t('No working hours for this day.')}</p>)}
      </section>

      <dialog ref={dialog} className={`${recordsStyles['admin-record-dialog']} ${vendorAvailabilityStyles['availability-dialog']}`} aria-labelledby="availability-dialog-title"
        onClose={() => setEditor(null)} onCancel={event => { if (saving) event.preventDefault() }}>
        {editor && <>
          <h2 id="availability-dialog-title">{t(editor.id ? 'Edit weekly hours' : 'Add weekly hours')}</h2>
          <form className={`${recordsStyles['admin-record-form']} ${vendorAvailabilityStyles['admin-record-form']}`} onSubmit={save} aria-busy={saving}>
            {showError && records.error && <p className={recordsStyles['admin-record-error']} role="alert">{t(records.error)}</p>}
            <label className={recordsStyles['admin-record-field']} data-admin-record-field="">{t('Day')}
              <select name="day_of_week" defaultValue={editor.day_of_week} required disabled={saving}>
                {weekdays.map((name, index) => <option key={name} value={index}>{t(name)}</option>)}
              </select>
            </label>
            <div className={vendorAvailabilityStyles['availability-time-fields']}>
              <label className={recordsStyles['admin-record-field']} data-admin-record-field="">{t('Start time')}
                <input name="start_time" type="time" defaultValue={editor.start_time?.slice(0, 5)} required disabled={saving} />
              </label>
              <label className={recordsStyles['admin-record-field']} data-admin-record-field="">{t('End time')}
                <input name="end_time" type="time" defaultValue={editor.end_time?.slice(0, 5)} required disabled={saving} />
              </label>
            </div>
            <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
              <button className={vendorAvailabilityStyles['availability-primary']} type="submit" disabled={saving}>
                <AdminIcon name={editor.id ? 'save' : 'plus'} size={18} />{t(editor.id ? 'Save changes' : 'Add hours')}
              </button>
              <AdminIconAction icon="close" label="Cancel" showLabel onClick={() => setEditor(null)} disabled={saving} />
            </div>
          </form>
        </>}
      </dialog>
    </div>
  )
}
