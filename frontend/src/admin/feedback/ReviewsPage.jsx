import { useAdminLocale } from '../adminLocale'
import AdminAction from '../shared/AdminAction'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'
import recordsStyles from '../shared/records.module.css'

export default function ReviewsPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  return (
    <AdminListing title={t('Reviews')} endpoint="/api/admin/reviews" onSessionExpired={onSessionExpired}>
      {({ data, retry }) => (
        <AdminTable label={t('Reviews')} rows={data.data} columns={[
          [t('Reviewer'), review => review.reviewer_name], [t('Reviewed user'), review => review.reviewed_name],
          [t('Rating'), review => `${review.rating}/5`], [t('Comment'), review => <span dir="auto">{review.comment || '-'}</span>],
          [t('Visibility'), review => review.is_active ? t('Visible') : t('Hidden')],
          [t('Actions'), review => {
            const action = review.is_active ? 'Hide' : 'Show'
            const url = `/api/admin/reviews/${review.id}`

            return (
              <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
                <AdminAction icon={action === 'Hide' ? 'hidden' : 'view'} label={t(action)} title={t('{action} review #{id}?', { action: t(action), id: review.id })} method="put" url={url}
                  data={{ is_active: !review.is_active }} onComplete={retry} onSessionExpired={onSessionExpired} />
                <AdminAction icon="delete" label={t('Delete')} title={t('Delete review #{id}?', { id: review.id })} method="delete" url={url}
                  confirmLabel={t('Confirm deletion')} danger onComplete={retry} onSessionExpired={onSessionExpired} />
              </div>
            )
          }],
        ]} />
      )}
    </AdminListing>
  )
}
