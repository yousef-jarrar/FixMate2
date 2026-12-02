import { Link } from 'react-router-dom'
import AdminAction from '../shared/AdminAction'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'
import { amount, label } from '../shared/adminDisplay'

export default function CancellationsPage({ onSessionExpired }) {
  return (
    <AdminListing title="Cancellations" endpoint="/api/admin/cancellations" onSessionExpired={onSessionExpired}>
      {({ data, retry }) => (
        <AdminTable label="Cancellations" rows={data.data} columns={[
          ['Booking', entry => <Link to={`/admin/bookings/${entry.id}`}>#{entry.id} {entry.service_name}</Link>],
          ['Original price', entry => amount(entry.original_price)], ['Customer', entry => entry.customer_name],
          ['Visit date', entry => entry.booking_date], ['Cancelled by', entry => entry.cancelled_by ? label(entry.cancelled_by) : 'System'],
          ['Cancelled at', entry => entry.cancelled_at], ['Penalty', entry => amount(entry.cancellation_penalty)],
          ['Actions', entry => (
            <AdminAction label="Archive" title={`Archive cancellation #${entry.id}?`} method="delete"
              url={`/api/admin/cancellations/${entry.id}`} danger onComplete={retry} onSessionExpired={onSessionExpired} />
          )],
        ]} />
      )}
    </AdminListing>
  )
}
