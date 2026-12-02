import { useId } from 'react'
import AdminAction from '../shared/AdminAction'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'
import { amount, label } from '../shared/adminDisplay'

const fields = [
  { name: 'search', label: 'Search service requests', placeholder: 'Service or technician' },
  { name: 'status', label: 'Status', options: ['pending', 'approved', 'rejected', 'withdrawn'] },
]

function ServiceRequestActions({ offer, retry, onSessionExpired }) {
  const reason = useId()
  const url = `/api/admin/service-requests/${offer.id}`

  if (offer.status !== 'pending') return <span dir="auto">{offer.rejection_reason || '-'}</span>

  return (
    <div className="admin-record-actions">
      <AdminAction label="Approve" title={`Approve ${offer.name}?`} method="patch" url={url}
        data={{ decision: 'active' }} onComplete={retry} onSessionExpired={onSessionExpired} />
      <AdminAction label="Reject" title={`Reject ${offer.name}?`} method="patch" url={url} danger
        formData={form => ({ decision: 'rejected', rejection_reason: form.get('rejection_reason') })}
        onComplete={retry} onSessionExpired={onSessionExpired}>
        <div className="admin-record-field">
          <label htmlFor={reason}>Rejection reason</label>
          <textarea id={reason} name="rejection_reason" maxLength={500} rows={3} required />
        </div>
      </AdminAction>
    </div>
  )
}

export default function ServiceRequestsPage({ onSessionExpired }) {
  return (
    <AdminListing title="Service requests" endpoint="/api/admin/service-requests" fields={fields} onSessionExpired={onSessionExpired}>
      {({ data, retry }) => (
        <AdminTable label="Service requests" rows={data.data} columns={[
          ['Image', offer => offer.image_url && <img className="admin-record-photo" src={offer.image_url} alt="" loading="lazy" referrerPolicy="strict-origin" />],
          ['Service', offer => offer.name],
          ['Category', offer => offer.category_name],
          ['Technician', offer => offer.technician_name],
          ['Description', offer => <span dir="auto">{offer.description}</span>],
          ['Price', offer => amount(offer.price)],
          ['Duration', offer => offer.duration_minutes ? `${offer.duration_minutes} min` : null],
          ['Status', offer => offer.status === 'active' ? 'Approved' : label(offer.status)],
          ['Decision', offer => <ServiceRequestActions offer={offer} retry={retry} onSessionExpired={onSessionExpired} />],
        ]} />
      )}
    </AdminListing>
  )
}
