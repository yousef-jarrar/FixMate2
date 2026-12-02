import { Link } from 'react-router-dom'
import AdminIcon from '../shared/AdminIcon'
import AdminTable from '../shared/AdminTable'
import { amount, label } from '../shared/adminDisplay'

export default function BookingTable({ bookings, listSearch }) {
  return (
    <AdminTable label="Bookings table" rows={bookings} emptyMessage="No bookings match the current view."
      columns={[
        ['ID', booking => `#${booking.id}`],
        ['Service', booking => <bdi className="bookings-cell-title">{booking.service_name}</bdi>],
        ['Customer', booking => <bdi>{booking.customer_name || '-'}</bdi>],
        ['Technician', booking => <bdi>{booking.technician_name || '-'}</bdi>],
        ['Date and time', booking => (
          <span className="bookings-nowrap">
            <bdi className="bookings-cell-title">{booking.booking_date || '-'}</bdi>
            {booking.start_time && booking.end_time && <small>{booking.start_time} &ndash; {booking.end_time}</small>}
          </span>
        )],
        ['Price', booking => <bdi className="bookings-nowrap">{amount(booking.original_price)}</bdi>],
        ['Status', booking => <span className="admin-status" data-status={booking.status}>{label(booking.status)}</span>],
        ['Details', booking => (
          <Link className="admin-icon-button"
            to={{ pathname: `/admin/bookings/${booking.id}`, search: listSearch }}
            aria-label={`View booking #${booking.id}`} title="View booking">
            <AdminIcon name="view" />
          </Link>
        )],
      ]} />
  )
}
