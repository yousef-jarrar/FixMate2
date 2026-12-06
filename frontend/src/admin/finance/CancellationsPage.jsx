import { useAdminLocale } from '../adminLocale'
import { Link } from 'react-router-dom'
import AdminAction from '../shared/AdminAction'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'
import { adminDate, amount, label } from '../shared/adminDisplay'

export default function CancellationsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  return (
    <AdminListing title={t('Cancellations')} endpoint="/api/admin/cancellations" onSessionExpired={onSessionExpired}>
      {({ data, retry }) => (
        <AdminTable label={t('Cancellations')} rows={data.data} columns={[
          [t('Booking'), entry => <Link to={`/admin/bookings/${entry.id}`}>#{entry.id} {entry.service_name}</Link>],
          [t('Original price'), entry => amount(entry.original_price)], [t('Customer'), entry => entry.customer_name],
          [t('Visit date'), entry => adminDate(entry.booking_date)], [t('Cancelled by'), entry => entry.cancelled_by ? t(label(entry.cancelled_by)) : t('System')],
          [t('Cancelled at'), entry => adminDate(entry.cancelled_at)], [t('Penalty'), entry => amount(entry.cancellation_penalty)],
          [t('Actions'), entry => (
            <AdminAction icon="archive" label={t('Archive')} title={t('Archive cancellation #{id}?', { id: entry.id })} method="delete"
              url={`/api/admin/cancellations/${entry.id}`} danger onComplete={retry} onSessionExpired={onSessionExpired} />
          )],
        ]} />
      )}
    </AdminListing>
  )
}
