import { useAdminLocale } from '../adminLocale'
import { useId } from 'react'
import AdminAction from '../shared/AdminAction'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'
import { amount, label } from '../shared/adminDisplay'
import recordsStyles from '../shared/records.module.css'

const fields = [
  { name: 'search', label: 'Search service requests', placeholder: 'Service or technician' },
  { name: 'status', label: 'Status', options: ['pending', 'approved', 'rejected', 'withdrawn'] },
]

function ServiceRequestActions({ offer, retry, onSessionExpired }) {
  const { t } = useAdminLocale()
  const reason = useId()
  const url = `/api/admin/service-requests/${offer.id}`

  if (offer.status !== 'pending') return <span dir="auto">{offer.rejection_reason || '-'}</span>

  return (
    <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
      <AdminAction label={t('Approve')} title={t('Approve {name}?', { name: offer.name })} method="patch" url={url}
        data={{ decision: 'active' }} onComplete={retry} onSessionExpired={onSessionExpired} />
      <AdminAction icon="close" label={t('Reject')} title={t('Reject {name}?', { name: offer.name })} method="patch" url={url} danger
        formData={form => ({ decision: 'rejected', rejection_reason: form.get('rejection_reason') })}
        onComplete={retry} onSessionExpired={onSessionExpired}>
        <div className={recordsStyles['admin-record-field']} data-admin-record-field="">
          <label htmlFor={reason}>{t('Rejection reason')}</label>
          <textarea id={reason} name="rejection_reason" maxLength={500} rows={3} required />
        </div>
      </AdminAction>
    </div>
  )
}

export default function ServiceRequestsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  return (
    <AdminListing title={t('Service requests')} endpoint="/api/admin/service-requests" fields={fields} onSessionExpired={onSessionExpired}>
      {({ data, retry }) => (
        <AdminTable label={t('Service requests')} rows={data.data} columns={[
          [t('Image'), offer => offer.image_url && <img className={recordsStyles['admin-record-photo']} src={offer.image_url} alt="" loading="lazy" referrerPolicy="strict-origin" />],
          [t('Service'), offer => offer.name],
          [t('Category'), offer => offer.category_name],
          [t('Technician'), offer => offer.technician_name],
          [t('Description'), offer => <span dir="auto">{offer.description}</span>],
          [t('Price'), offer => amount(offer.price)],
          [t('Duration'), offer => offer.duration_minutes ? `${offer.duration_minutes} min` : null],
          [t('Status'), offer => offer.status === 'active' ? t('Approved') : t(label(offer.status))],
          [t('Decision'), offer => <ServiceRequestActions offer={offer} retry={retry} onSessionExpired={onSessionExpired} />],
        ]} />
      )}
    </AdminListing>
  )
}
