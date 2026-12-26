import { paymentUrls } from '../../api/payments'
import { useAdminLocale } from '../adminLocale'
import AdminIconAction from '../shared/AdminIconAction'
import { Link } from 'react-router-dom'
import AdminAction from '../shared/AdminAction'
import AdminDialog from '../shared/AdminDialog'
import AdminDownload from '../shared/AdminDownload'
import AdminFields from '../shared/AdminFields'
import { adminDate, amount, label } from '../shared/adminDisplay'
import recordsStyles from '../shared/records.module.css'

export default function RefundDetails({ refund, retry, onSessionExpired }) {
  const { t } = useAdminLocale()
  const settlement = refund.settlement
  const url = paymentUrls.adminRefund(refund.id)

  return (
    <AdminDialog label={t('View refund')} title={t('Refund #{id}', { id: refund.id })}>
      {close => (
        <>
          <AdminFields title={refund.service_name || t('Refund details')} fields={[
            [t('Booking'), <Link to={`/admin/bookings/${refund.booking_id}`}>#{refund.booking_id}</Link>],
            [t('Customer'), refund.customer_name], [t('Technician'), refund.technician_name],
            [t('Status'), t(label(refund.status))], [t('Request date'), adminDate(refund.created_at)], [t('Completed at'), adminDate(refund.completed_at)],
            [t('Reason'), refund.reason], [t('Review date'), adminDate(refund.reviewed_at)],
            [t('Refund amount'), amount(refund.refund_amount)], [t('Type'), refund.is_no_show ? t('No-show') : t('Standard')],
            [t('Evidence'), refund.evidence_url && (
              <AdminDownload label={t('Download evidence')} url={refund.evidence_url} fallbackName="refund-evidence" onSessionExpired={onSessionExpired} />
            )],
          ]} />
          {settlement && (
            <AdminFields title={t('Estimated settlement')} fields={[
              [t('Base amount'), amount(settlement.base)], [t('Customer refund if approved'), amount(settlement.customer)],
              ...(!refund.is_no_show ? [
                [t('Technician share if approved'), amount(settlement.technician_on_approval)],
                [t('Technician payout if rejected'), amount(settlement.technician_on_rejection)],
                [t('Platform share'), amount(settlement.platform)],
              ] : []),
            ]} />
          )}
          <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="" data-labeled="">
            <AdminIconAction showLabel directional icon="back" label="Close details" onClick={close} />
            {refund.status === 'pending' && (
              <>
                <AdminAction showLabel confirmLabel="Confirm approval" label={t('Approve refund')} title={t('Approve refund?')} method="patch" url={url}
                  data={{ decision: 'accepted' }} onComplete={retry} onSessionExpired={onSessionExpired} />
                <AdminAction showLabel confirmLabel="Confirm rejection" icon="close" label={t('Reject refund')} title={t('Reject refund?')} method="patch" url={url}
                  data={{ decision: 'rejected' }} danger onComplete={retry} onSessionExpired={onSessionExpired} />
              </>
            )}
          </div>
        </>
      )}
    </AdminDialog>
  )
}
