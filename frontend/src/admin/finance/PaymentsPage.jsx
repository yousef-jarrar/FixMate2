import { paymentUrls } from '../../api/payments'
import { useAdminLocale } from '../adminLocale'
import { Link } from 'react-router-dom'
import AdminListing from '../shared/AdminListing'
import AdminSummary from '../shared/AdminSummary'
import AdminTable from '../shared/AdminTable'
import { adminDate, amount, label, recordLink } from '../shared/adminDisplay'
import recordsStyles from '../shared/records.module.css'

const fields = [
  { name: 'q', label: 'Search payments', placeholder: 'Payment, booking, service, or customer', maxLength: 100 },
  { name: 'status', label: 'Status', options: ['pending', 'paid', 'failed', 'refunded'] },
  { name: 'method', label: 'Payment method', options: ['card', 'cash', 'simulated'] },
  { name: 'from', label: 'Paid from', type: 'date' },
  { name: 'to', label: 'Paid to', type: 'date' },
]

export default function PaymentsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  return (
    <AdminListing title={t('Payments')} endpoint={paymentUrls.adminPayments} fields={fields}
      onSessionExpired={onSessionExpired} summary={data => <AdminSummary items={[
        [t('Paid total'), amount(data.paidTotal)], [t('Paid payments'), data.paidCount],
        [t('Pending'), data.pendingCount], [t('Refunded total'), amount(data.refundedTotal)],
      ]} />}>
      {({ data, search }) => (
        <AdminTable label={t('Payments')} rows={data.data} columns={[
          [t('Payment'), payment => <Link to={recordLink(`/admin/payments/${payment.id}`, search)}>#{payment.id}</Link>],
          [t('Service and booking'), payment => (
            <>{payment.service_name || '-'} <Link to={`/admin/bookings/${payment.booking_id}`}>#{payment.booking_id}</Link>{payment.booking_archived && ' (Archived)'}</>
          )],
          [t('Customer'), payment => payment.customer_name], [t('Total received'), payment => amount(payment.total_received)],
          [t('Method'), payment => t(label(payment.payment_method))], [t('Paid at'), payment => adminDate(payment.paid_at)],
          [t('Status'), payment => <span className={recordsStyles['admin-status']} data-admin-status="" data-status={payment.status}>{t(label(payment.status))}</span>],
        ]} />
      )}
    </AdminListing>
  )
}
