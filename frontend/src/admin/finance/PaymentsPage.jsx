import { Link } from 'react-router-dom'
import AdminListing from '../shared/AdminListing'
import AdminSummary from '../shared/AdminSummary'
import AdminTable from '../shared/AdminTable'
import { amount, label, recordLink } from '../shared/adminDisplay'

const fields = [
  { name: 'q', label: 'Search payments', placeholder: 'Payment, booking, service, or customer', maxLength: 100 },
  { name: 'status', label: 'Status', options: ['pending', 'paid', 'failed', 'refunded'] },
  { name: 'method', label: 'Payment method', options: ['card', 'cash', 'simulated'] },
  { name: 'from', label: 'Paid from', type: 'date' },
  { name: 'to', label: 'Paid to', type: 'date' },
]

export default function PaymentsPage({ onSessionExpired }) {
  return (
    <AdminListing title="Payments" endpoint="/api/admin/payments" fields={fields}
      onSessionExpired={onSessionExpired} summary={data => <AdminSummary items={[
        ['Paid total', amount(data.paidTotal)], ['Paid payments', data.paidCount],
        ['Pending', data.pendingCount], ['Refunded total', amount(data.refundedTotal)],
      ]} />}>
      {({ data, search }) => (
        <AdminTable label="Payments" rows={data.data} columns={[
          ['Payment', payment => <Link to={recordLink(`/admin/payments/${payment.id}`, search)}>#{payment.id}</Link>],
          ['Service and booking', payment => (
            <>{payment.service_name || '-'} <Link to={`/admin/bookings/${payment.booking_id}`}>#{payment.booking_id}</Link>{payment.booking_archived && ' (Archived)'}</>
          )],
          ['Customer', payment => payment.customer_name], ['Amount', payment => amount(payment.amount)],
          ['Method', payment => label(payment.payment_method)], ['Paid at', payment => payment.paid_at],
          ['Status', payment => <span className="admin-status" data-status={payment.status}>{label(payment.status)}</span>],
        ]} />
      )}
    </AdminListing>
  )
}
