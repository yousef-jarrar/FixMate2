import { Link } from 'react-router-dom'
import AdminTable from '../shared/AdminTable'
import { amount, label } from '../shared/adminDisplay'

const transactionColumns = [
  ['Type', entry => label(entry.transaction_type)], ['Amount', entry => amount(entry.amount)],
  ['Description', entry => <span dir="auto">{entry.description || '-'}</span>],
  ['Date', entry => entry.created_at],
]

export default function WalletTable({ rows, includeBookings = false }) {
  return (
    <AdminTable label="Wallet transactions" rows={rows} columns={[
      ['ID', entry => `#${entry.id}`],
      ...(includeBookings ? [
        ['Technician', entry => entry.technician_name],
        ['Booking', entry => entry.booking_id && (
          <Link to={`/admin/bookings/${entry.booking_id}`}>#{entry.booking_id} {entry.service_name}</Link>
        )],
      ] : []),
      ...transactionColumns,
    ]} />
  )
}
