import { paymentUrls } from '../../api/payments'
import { useAdminLocale } from '../adminLocale'
import AdminListing from '../shared/AdminListing'
import AdminSummary from '../shared/AdminSummary'
import AdminTable from '../shared/AdminTable'
import { adminDate, amount, label } from '../shared/adminDisplay'
import RefundDetails from './RefundDetails'

const fields = [
  { name: 'search', label: 'Search refunds', placeholder: 'Request, booking, service, or customer', maxLength: 255 },
  { name: 'status', label: 'Status', options: ['pending', 'accepted', 'rejected'] },
]

export default function RefundsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  return (
    <AdminListing title={t('Refunds')} endpoint={paymentUrls.adminRefunds} fields={fields} onSessionExpired={onSessionExpired}
      summary={({ stats }) => <AdminSummary items={[
        [t('Total requests'), stats.total], [t('Pending'), stats.pending], [t('Accepted'), stats.accepted], [t('Rejected'), stats.rejected],
      ]} />}>
      {({ data, retry }) => (
        <AdminTable label={t('Refunds')} rows={data.data} columns={[
          [t('Request'), refund => `#${refund.id}`], [t('Customer'), refund => refund.customer_name],
          [t('Service'), refund => refund.service_name], [t('Technician'), refund => refund.technician_name],
          [t('Original price'), refund => amount(refund.original_price)], [t('Requested at'), refund => adminDate(refund.created_at)],
          [t('Status'), refund => t(label(refund.status))],
          [t('Details'), refund => <RefundDetails refund={refund} retry={retry} onSessionExpired={onSessionExpired} />],
        ]} />
      )}
    </AdminListing>
  )
}
