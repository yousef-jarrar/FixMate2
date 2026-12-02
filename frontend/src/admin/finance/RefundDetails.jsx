import { Link } from 'react-router-dom'
import AdminAction from '../shared/AdminAction'
import AdminDialog from '../shared/AdminDialog'
import AdminDownload from '../shared/AdminDownload'
import AdminFields from '../shared/AdminFields'
import { amount, label } from '../shared/adminDisplay'

export default function RefundDetails({ refund, retry, onSessionExpired }) {
  const settlement = refund.settlement
  const url = `/api/admin/refunds/${refund.id}`

  return (
    <AdminDialog label="View refund" title={`Refund #${refund.id}`}>
      {close => (
        <>
          <AdminFields title={refund.service_name || 'Refund details'} fields={[
            ['Booking', <Link to={`/admin/bookings/${refund.booking_id}`}>#{refund.booking_id}</Link>],
            ['Customer', refund.customer_name], ['Technician', refund.technician_name],
            ['Status', label(refund.status)], ['Request date', refund.created_at], ['Completed at', refund.completed_at],
            ['Reason', refund.reason], ['Review date', refund.reviewed_at],
            ['Refund amount', amount(refund.refund_amount)], ['Type', refund.is_no_show ? 'No-show' : 'Standard'],
            ['Evidence', refund.evidence_url && (
              <AdminDownload label="Download evidence" url={refund.evidence_url} fallbackName="refund-evidence" onSessionExpired={onSessionExpired} />
            )],
          ]} />
          {settlement && (
            <AdminFields title="Estimated settlement" fields={[
              ['Base amount', amount(settlement.base)], ['Customer refund if approved', amount(settlement.customer)],
              ...(!refund.is_no_show ? [
                ['Technician share if approved', amount(settlement.technician_on_approval)],
                ['Technician payout if rejected', amount(settlement.technician_on_rejection)],
                ['Platform share', amount(settlement.platform)],
              ] : []),
            ]} />
          )}
          <div className="admin-record-actions">
            <button type="button" onClick={close}>Close</button>
            {refund.status === 'pending' && (
              <>
                <AdminAction label="Approve refund" title="Approve refund?" method="patch" url={url}
                  data={{ decision: 'accepted' }} onComplete={retry} onSessionExpired={onSessionExpired} />
                <AdminAction label="Reject refund" title="Reject refund?" method="patch" url={url}
                  data={{ decision: 'rejected' }} danger onComplete={retry} onSessionExpired={onSessionExpired} />
              </>
            )}
          </div>
        </>
      )}
    </AdminDialog>
  )
}
