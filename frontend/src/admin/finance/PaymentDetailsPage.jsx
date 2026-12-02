import { useAdminLocale } from '../adminLocale'
import { Link, useParams } from 'react-router-dom'
import AdminFields from '../shared/AdminFields'
import AdminRecordPage from '../shared/AdminRecordPage'
import { amount, label } from '../shared/adminDisplay'
import WalletTable from './WalletTable'

export default function PaymentDetailsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  const { recordId } = useParams()

  return (
    <AdminRecordPage title={t('Payment #{id}', { id: recordId })} endpoint={`/api/admin/payments/${encodeURIComponent(recordId)}`}
      back="/admin/payments" backLabel={t('Back to payments')} onSessionExpired={onSessionExpired}>
      {payment => (
        <>
          <div className="admin-record-grid">
            <AdminFields title={t('Payment details')} fields={[
              [t('Status'), t(label(payment.status))], [t('Amount'), amount(payment.amount)],
              [t('Method'), t(label(payment.payment_method))], [t('Paid at'), payment.paid_at],
              [t('Original booking price'), amount(payment.original_price)], [t('Remaining amount'), amount(payment.remaining_amount)],
              ...(payment.balance_paid_at ? [[t('Balance payment'), `${amount(payment.balance_paid_amount)} · ${payment.balance_paid_at}`]] : []),
            ]} />
            {payment.booking_id && (
              <AdminFields title={payment.service_name || t('Booking')} fields={[
                [t('Booking'), <Link to={`/admin/bookings/${payment.booking_id}`}>#{payment.booking_id}{payment.booking_archived && ' (Archived)'}</Link>],
                [t('Visit'), [payment.booking_date, payment.booking_time].filter(Boolean).join(' · ') || '-'],
                [t('Customer'), payment.customer_name], [t('Technician'), payment.technician_name],
                [t('Refund request'), payment.has_refund ? t('On file') : t('None')],
              ]} />
            )}
          </div>
          <section className="dashboard-panel">
            <h2>{t('Wallet transactions')}</h2>
            <WalletTable rows={payment.transactions} />
          </section>
        </>
      )}
    </AdminRecordPage>
  )
}
