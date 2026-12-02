import { useAdminLocale } from '../adminLocale'
import { Link } from 'react-router-dom'
import AdminTable from '../shared/AdminTable'
import { amount, label } from '../shared/adminDisplay'

const transactionColumns = [
  ['Type', entry => label(entry.transaction_type)], ['Amount', entry => amount(entry.amount)],
  ['Description', entry => <span dir="auto">{entry.description || '-'}</span>],
  ['Date', entry => entry.created_at],
]

export default function WalletTable({ rows, includeBookings = false }) {
  const { t } = useAdminLocale()
  return (
    <AdminTable label={t('Wallet transactions')} rows={rows} columns={[
      [t('ID'), entry => `#${entry.id}`],
      ...(includeBookings ? [
        [t('Technician'), entry => entry.technician_name],
        [t('Booking'), entry => entry.booking_id && (
          <Link to={`/admin/bookings/${entry.booking_id}`}>#{entry.booking_id} {entry.service_name}</Link>
        )],
      ] : []),
      ...transactionColumns,
    ]} />
  )
}
