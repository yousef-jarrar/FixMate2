import AdminAction from '../shared/AdminAction'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'

export default function ReviewsPage({ onSessionExpired }) {
  return (
    <AdminListing title="Reviews" endpoint="/api/admin/reviews" onSessionExpired={onSessionExpired}>
      {({ data, retry }) => (
        <AdminTable label="Reviews" rows={data.data} columns={[
          ['Reviewer', review => review.reviewer_name], ['Reviewed user', review => review.reviewed_name],
          ['Rating', review => `${review.rating}/5`], ['Comment', review => <span dir="auto">{review.comment || '-'}</span>],
          ['Visibility', review => review.is_active ? 'Visible' : 'Hidden'],
          ['Actions', review => {
            const action = review.is_active ? 'Hide' : 'Show'
            const url = `/api/admin/reviews/${review.id}`

            return (
              <div className="admin-record-actions">
                <AdminAction label={action} title={`${action} review #${review.id}?`} method="put" url={url}
                  data={{ is_active: !review.is_active }} onComplete={retry} onSessionExpired={onSessionExpired} />
                <AdminAction label="Delete" title={`Delete review #${review.id}?`} method="delete" url={url}
                  confirmLabel="Confirm deletion" danger onComplete={retry} onSessionExpired={onSessionExpired} />
              </div>
            )
          }],
        ]} />
      )}
    </AdminListing>
  )
}
