import { paymentUrls } from '../../api/payments'
import { useAdminLocale } from '../adminLocale'
import { Link } from 'react-router-dom'
import AdminListing from '../shared/AdminListing'
import AdminSummary from '../shared/AdminSummary'
import styles from './payments.module.css'
import { adminDate, amount, label, recordLink } from '../shared/adminDisplay'
import recordsStyles from '../shared/records.module.css'

const fields = [
  { name: 'q', label: 'Search payments', placeholder: 'Payment, booking, service, or customer', maxLength: 100 },
  { name: 'status', label: 'Status', options: ['pending', 'paid', 'failed', 'refunded'] },
  { name: 'method', label: 'Payment method', options: ['card', 'cash', { value: 'stripe_test', label: 'Stripe (test)' }, { value: 'simulated', label: 'No funds charged' }] },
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
        <div className={styles.payments}>
          <table aria-label={t('Payments')}>
            <thead>
              <tr>
                {['Service and booking', 'Customer', 'Amount', 'Paid at', 'Status'].map(key => (
                  <th key={key} scope="col">{t(key)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.data.length === 0 && <tr><td colSpan={5}>{t('No records found.')}</td></tr>}
              {data.data.map(payment => (
                <tr key={payment.id} className={styles.row}>
                  <td className={styles.service}>
                    <Link to={recordLink(`/admin/payments/${payment.id}`, search)} target="_blank" rel="noopener noreferrer"
                      title={t('Open payment #{id} in a new tab', { id: payment.id })}>
                      <bdi>{payment.service_name || t('Booking')}</bdi> <bdi dir="ltr">#{payment.booking_id}</bdi>
                      {payment.booking_archived && ` (${t('Archived')})`}
                    </Link>
                  </td>
                  <td data-label={t('Customer')}><bdi>{payment.customer_name || '–'}</bdi></td>
                  <td data-label={t('Amount')}><bdi>{amount(payment.refund_amount ?? payment.total_received ?? payment.amount)}</bdi></td>
                  <td data-label={t('Paid at')}><bdi>{adminDate(payment.paid_at, { hideTime: true })}</bdi></td>
                  <td className={styles.status}>
                    <span className={recordsStyles['admin-status']} data-admin-status="" data-status={payment.status}>{t(label(payment.status))}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminListing>
  )
}
