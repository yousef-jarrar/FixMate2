import { Link, useParams } from 'react-router-dom'
import AdminFields from '../shared/AdminFields'
import AdminRecordPage from '../shared/AdminRecordPage'
import { amount, label } from '../shared/adminDisplay'
import WalletTable from './WalletTable'

export default function PaymentDetailsPage({ onSessionExpired }) {
  const { recordId } = useParams()

  return (
    <AdminRecordPage title={`Payment #${recordId}`} endpoint={`/api/admin/payments/${encodeURIComponent(recordId)}`}
      back="/admin/payments" backLabel="Back to payments" onSessionExpired={onSessionExpired}>
      {payment => (
        <>
          <div className="admin-record-grid">
            <AdminFields title="Payment details" fields={[
              ['Status', label(payment.status)], ['Amount', amount(payment.amount)],
              ['Method', label(payment.payment_method)], ['Paid at', payment.paid_at],
              ['Original booking price', amount(payment.original_price)], ['Remaining amount', amount(payment.remaining_amount)],
              ...(payment.balance_paid_at ? [['Balance payment', `${amount(payment.balance_paid_amount)} · ${payment.balance_paid_at}`]] : []),
            ]} />
            {payment.booking_id && (
              <AdminFields title={payment.service_name || 'Booking'} fields={[
                ['Booking', <Link to={`/admin/bookings/${payment.booking_id}`}>#{payment.booking_id}{payment.booking_archived && ' (Archived)'}</Link>],
                ['Visit', [payment.booking_date, payment.booking_time].filter(Boolean).join(' · ') || '-'],
                ['Customer', payment.customer_name], ['Technician', payment.technician_name],
                ['Refund request', payment.has_refund ? 'On file' : 'None'],
              ]} />
            )}
          </div>
          <section className="dashboard-panel">
            <h2>Wallet transactions</h2>
            <WalletTable rows={payment.transactions} />
          </section>
        </>
      )}
    </AdminRecordPage>
  )
}
