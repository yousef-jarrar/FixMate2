import { paymentUrls } from '../../api/payments'
import { useAdminLocale } from '../adminLocale'
import { Link, useParams } from 'react-router-dom'
import AdminIcon from '../shared/AdminIcon'
import AdminRecordPage from '../shared/AdminRecordPage'
import { adminDate, amount, label } from '../shared/adminDisplay'
import WalletTable from './WalletTable'
import styles from './payments.module.css'
import recordsStyles from '../shared/records.module.css'

function DetailRow({ title, children, date }) {
  return (
    <div>
      <dt>{title}</dt>
      <dd><bdi>{children || '–'}</bdi>{date && <small>{adminDate(date)}</small>}</dd>
    </div>
  )
}

function PaymentReceipt({ payment }) {
  const { t } = useAdminLocale()
  const refunded = payment.refund_amount != null
  const total = payment.refund_amount ?? payment.total_received ?? payment.amount
  const method = payment.payment_method === 'simulated' ? 'No funds charged' : payment.payment_method === 'stripe_test' ? 'Stripe (test)' : label(payment.payment_method)

  return (
    <article className={styles.receipt}>
      <header className={styles.summary}>
        <div>
          <span>{t(refunded ? 'Refund amount' : payment.status === 'paid' ? 'Total received' : 'Amount')}</span>
          <strong><bdi>{amount(total)}</bdi></strong>
        </div>
        <span className={recordsStyles['admin-status']} data-status={payment.status}>{t(label(payment.status))}</span>
      </header>
      <div className={styles.panels}>
        <section>
          <h2><AdminIcon name="payments" />{t('Payment details')}</h2>
          <dl>
            <DetailRow title={t('Original booking price')}>{amount(payment.original_price)}</DetailRow>
            <DetailRow title={t('Deposit')} date={payment.paid_at}>{amount(payment.amount)}</DetailRow>
            {payment.balance_paid_at && <DetailRow title={t('Balance payment')} date={payment.balance_paid_at}>{amount(payment.balance_paid_amount)}</DetailRow>}
            <DetailRow title={t('Remaining amount')}>{amount(payment.remaining_amount)}</DetailRow>
            <DetailRow title={t('Payment method')}>{t(method)}</DetailRow>
            <DetailRow title={t('Refund request')}>{payment.refund_status ? t(label(payment.refund_status)) : t('None')}</DetailRow>
          </dl>
        </section>
        {payment.booking_id && (
          <section>
            <h2><AdminIcon name="bookings" />{t('Booking details')}</h2>
            <dl>
              <DetailRow title={t('Service')}>{payment.service_name}</DetailRow>
              <DetailRow title={t('Customer')}>{payment.customer_name}</DetailRow>
              <DetailRow title={t('Technician')}>{payment.technician_name}</DetailRow>
              <DetailRow title={t('Visit')}>{[adminDate(payment.booking_date), payment.booking_time].filter(Boolean).join(' · ')}</DetailRow>
            </dl>
            <Link className={styles.booking} to={`/admin/bookings/${payment.booking_id}`}>
              {t('View booking')} <bdi dir="ltr">#{payment.booking_id}</bdi>
              {payment.booking_archived && ` (${t('Archived')})`} <AdminIcon name="next" />
            </Link>
          </section>
        )}
      </div>
      <section>
        <h2><AdminIcon name="wallet" />{t('Wallet transactions')}</h2>
        {payment.transactions.length ? <WalletTable rows={payment.transactions} /> : <p>{t('No wallet transactions for this payment.')}</p>}
      </section>
    </article>
  )
}

export default function PaymentDetailsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  const { recordId } = useParams()

  return (
    <AdminRecordPage title={t('Payment #{id}', { id: recordId })} endpoint={paymentUrls.adminPayment(recordId)}
      back="/admin/payments" backLabel={t('Back to payments')} onSessionExpired={onSessionExpired}>
      {payment => <PaymentReceipt payment={payment} />}
    </AdminRecordPage>
  )
}
