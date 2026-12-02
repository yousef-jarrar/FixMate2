import AdminListing from '../shared/AdminListing'
import AdminSummary from '../shared/AdminSummary'
import AdminTable from '../shared/AdminTable'
import { amount, label } from '../shared/adminDisplay'
import RefundDetails from './RefundDetails'

const fields = [
  { name: 'search', label: 'Search refunds', placeholder: 'Request, booking, service, or customer', maxLength: 255 },
  { name: 'status', label: 'Status', options: ['pending', 'accepted', 'rejected'] },
]

export default function RefundsPage({ onSessionExpired }) {
  return (
    <AdminListing title="Refunds" endpoint="/api/admin/refunds" fields={fields} onSessionExpired={onSessionExpired}
      summary={({ stats }) => <AdminSummary items={[
        ['Total requests', stats.total], ['Pending', stats.pending], ['Accepted', stats.accepted], ['Rejected', stats.rejected],
      ]} />}>
      {({ data, retry }) => (
        <AdminTable label="Refunds" rows={data.data} columns={[
          ['Request', refund => `#${refund.id}`], ['Customer', refund => refund.customer_name],
          ['Service', refund => refund.service_name], ['Technician', refund => refund.technician_name],
          ['Original price', refund => amount(refund.original_price)], ['Requested at', refund => refund.created_at],
          ['Status', refund => label(refund.status)],
          ['Details', refund => <RefundDetails refund={refund} retry={retry} onSessionExpired={onSessionExpired} />],
        ]} />
      )}
    </AdminListing>
  )
}
