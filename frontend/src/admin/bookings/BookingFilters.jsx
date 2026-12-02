import { useAdminLocale } from '../adminLocale'
import AdminIconAction from '../shared/AdminIconAction'
import { useState } from 'react'
import { label } from '../shared/adminDisplay'

export default function BookingFilters({ filters, statuses, clearTo, onSubmit }) {
  const { t } = useAdminLocale()
  const [selectedStatus, setSelectedStatus] = useState(filters.get('status') ?? '')
  const choices = statuses ?? []
  const showSelected = selectedStatus && !choices.includes(selectedStatus)

  function clearFields(event) {
    event.currentTarget.closest('form').reset()
    setSelectedStatus('')
  }

  return (
    <form className="dashboard-panel bookings-filters" role="search" aria-label={t('Booking filters')} onSubmit={onSubmit}>
      <div className="bookings-field bookings-search">
        <label htmlFor="bookings-search">{t('Search bookings')}</label>
        <input id="bookings-search" name="q" type="search" maxLength={100} defaultValue={filters.get('q') ?? ''} placeholder={t('ID, customer, technician, or service')} />
      </div>
      <div className="bookings-field">
        <label htmlFor="bookings-status">{t('Status')}</label>
        <select id="bookings-status" name="status" value={selectedStatus} onChange={event => setSelectedStatus(event.target.value)}>
          <option value="">{t('All statuses')}</option>
          {showSelected && <option value={selectedStatus}>{t(label(selectedStatus))}</option>}
          {choices.map(value => <option key={value} value={value}>{t(label(value))}</option>)}
        </select>
      </div>
      <div className="bookings-field">
        <label htmlFor="bookings-from">{t('From')}</label>
        <input id="bookings-from" name="from" type="date" defaultValue={filters.get('from') ?? ''} />
      </div>
      <div className="bookings-field">
        <label htmlFor="bookings-to">{t('To')}</label>
        <input id="bookings-to" name="to" type="date" defaultValue={filters.get('to') ?? ''} />
      </div>
      <div className="bookings-filter-actions">
        <AdminIconAction icon="filter" label="Apply filters" type="submit" />
        <AdminIconAction icon="clear" label="Clear" to={clearTo}
          onClick={clearFields} />
      </div>
    </form>
  )
}
