import { useState } from 'react'
import { Link } from 'react-router-dom'
import { label } from '../shared/adminDisplay'

export default function BookingFilters({ filters, statuses, clearTo, onSubmit }) {
  const [selectedStatus, setSelectedStatus] = useState(filters.get('status') ?? '')
  const choices = statuses ?? []
  const showSelected = selectedStatus && !choices.includes(selectedStatus)

  function clearFields(event) {
    event.currentTarget.closest('form').reset()
    setSelectedStatus('')
  }

  return (
    <form className="dashboard-panel bookings-filters" role="search" aria-label="Booking filters" onSubmit={onSubmit}>
      <div className="bookings-field bookings-search">
        <label htmlFor="bookings-search">Search bookings</label>
        <input id="bookings-search" name="q" type="search" maxLength={100} defaultValue={filters.get('q') ?? ''} placeholder="ID, customer, technician, or service" />
      </div>
      <div className="bookings-field">
        <label htmlFor="bookings-status">Status</label>
        <select id="bookings-status" name="status" value={selectedStatus} onChange={event => setSelectedStatus(event.target.value)}>
          <option value="">All statuses</option>
          {showSelected && <option value={selectedStatus}>{label(selectedStatus)}</option>}
          {choices.map(value => <option key={value} value={value}>{label(value)}</option>)}
        </select>
      </div>
      <div className="bookings-field">
        <label htmlFor="bookings-from">From</label>
        <input id="bookings-from" name="from" type="date" defaultValue={filters.get('from') ?? ''} />
      </div>
      <div className="bookings-field">
        <label htmlFor="bookings-to">To</label>
        <input id="bookings-to" name="to" type="date" defaultValue={filters.get('to') ?? ''} />
      </div>
      <div className="bookings-filter-actions">
        <button className="dashboard-primary" type="submit">Apply filters</button>
        <Link
          className="bookings-button"
          to={clearTo}
          onClick={clearFields}
        >
          Clear
        </Link>
      </div>
    </form>
  )
}
