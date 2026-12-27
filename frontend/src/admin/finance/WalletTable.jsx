import { useAdminLocale } from '../adminLocale'
import { Link } from 'react-router-dom'
import styles from './wallet.module.css'
import AdminTable from '../shared/AdminTable'
import { adminDate, amount, label } from '../shared/adminDisplay'

export default function WalletTable({ rows, includeBookings = false }) {
  const { t } = useAdminLocale()
  const columns = [
    [t('ID'), entry => <bdi>#{entry.id}</bdi>, 'id'],
    ...(includeBookings ? [
      [t('Technician'), entry => <bdi>{entry.technician_name || '-'}</bdi>],
      [t('Booking'), entry => entry.booking_id && (
        <Link to={`/admin/bookings/${entry.booking_id}`}><bdi>#{entry.booking_id}</bdi> {entry.service_name}</Link>
      ), 'booking'],
    ] : []),
    [t('Type'), entry => <span className={styles.type}>{t(label(entry.transaction_type))}</span>],
    [t('Booking total'), entry => amount(entry.earnings?.service_total)],
    [t('Platform commission'), entry => <>{amount(entry.earnings?.platform_commission)}
      {entry.earnings?.rapid_fee > 0 && <small style={{ display: 'block' }}>{t('Commission on rush fee')} · {amount(entry.earnings.fee_commission)}</small>}</>],
    [t('Wallet movement'), entry => amount(entry.amount), 'movement'],
    [t('Description'), entry => <span dir="auto">{entry.description || '-'}</span>, 'description'],
    [t('Date'), entry => adminDate(entry.created_at), 'date'],
  ]

  return (
    <div className={styles.wallet}>
      <AdminTable label={t('Wallet transactions')} rows={rows} columns={columns} />
    </div>
  )
}
