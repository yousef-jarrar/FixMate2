import { useAdminLocale } from '../adminLocale'
import { Link } from 'react-router-dom'
import AdminTable from '../shared/AdminTable'
import { adminDate, amount, label } from '../shared/adminDisplay'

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
      [t('Type'), entry => t(label(entry.transaction_type))],
      [t('Service price'), entry => amount(entry.earnings?.service_total)],
      [t('Platform commission'), entry => amount(entry.earnings?.platform_commission)],
      [t('Wallet movement'), entry => amount(entry.amount)],
      [t('Description'), entry => <span dir="auto">{entry.description || '-'}</span>],
      [t('Date'), entry => adminDate(entry.created_at)],
    ]} />
  )
}
