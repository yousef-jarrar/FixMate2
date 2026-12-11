import { useAdminLocale } from '../adminLocale'
import AdminIconAction from '../shared/AdminIconAction'
import { useState } from 'react'
import { label } from '../shared/adminDisplay'
import adminStyles from '../admin.module.css'
import bookingsStyles from './bookings.module.css'

export default function BookingFilters({ filters, statuses, clearTo, onSubmit, searchHint = 'ID, customer, technician, or service' }) {
  const { t } = useAdminLocale()
  const [selectedStatus, setSelectedStatus] = useState(filters.get('status') ?? '')
  const [from, setFrom] = useState(filters.get('from') ?? '')
  const choices = statuses ?? []
  const showSelected = selectedStatus && !choices.includes(selectedStatus)

  function clearFields(event) {
    event.currentTarget.closest('form').reset()
    setSelectedStatus('')
    setFrom('')
  }

  return (
    <form className={`${adminStyles['dashboard-panel']} ${bookingsStyles['bookings-filters']}`} data-dashboard-panel="" role="search" aria-label={t('Booking filters')} onSubmit={onSubmit}>
      <h2>{t('Booking filters')}</h2>
      <div className={`${bookingsStyles['bookings-field']} ${bookingsStyles['bookings-search']}`}>
        <label htmlFor="bookings-search">{t('Search bookings')}</label>
        <input id="bookings-search" name="q" type="search" maxLength={100} defaultValue={filters.get('q') ?? ''} placeholder={t(searchHint)} />
      </div>
      <div className={`${bookingsStyles['bookings-field']} ${bookingsStyles['bookings-status-field']}`}>
        <label htmlFor="bookings-status">{t('Booking status')}</label>
        <select id="bookings-status" name="status" value={selectedStatus} onChange={event => setSelectedStatus(event.target.value)}>
          <option value="">{t('All statuses')}</option>
          {showSelected && <option value={selectedStatus}>{t(label(selectedStatus))}</option>}
          {choices.map(value => <option key={value} value={value}>{t(label(value))}</option>)}
        </select>
      </div>
      <div className={bookingsStyles['bookings-field']}>
        <label htmlFor="bookings-from">{t('From')}</label>
        <input id="bookings-from" name="from" type="date" value={from} onChange={event => setFrom(event.target.value)} />
      </div>
      <div className={bookingsStyles['bookings-field']}>
        <label htmlFor="bookings-to">{t('To')}</label>
        <input id="bookings-to" name="to" type="date" min={from || undefined} defaultValue={filters.get('to') ?? ''} />
      </div>
      <div className={bookingsStyles['bookings-filter-actions']}>
        <AdminIconAction icon="filter" label="Apply filters" type="submit" showLabel />
        <AdminIconAction icon="clear" label="Clear" to={clearTo} showLabel
          onClick={clearFields} />
      </div>
    </form>
  )
}
