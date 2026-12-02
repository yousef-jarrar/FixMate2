import AdminAction from '../shared/AdminAction'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'
import CatalogEditor from './CatalogEditor'

const fields = [{ name: 'q', label: 'Search categories', maxLength: 100 }]

export default function CategoriesPage({ onSessionExpired }) {
  return (
    <AdminListing title="Categories" endpoint="/api/admin/categories" fields={fields}
      onSessionExpired={onSessionExpired} headerAction={(_data, retry) => (
        <CatalogEditor type="category" onComplete={retry} onSessionExpired={onSessionExpired} />
      )}>
      {({ data, retry }) => (
        <AdminTable label="Categories" rows={data.data} columns={[
          ['ID', category => `#${category.id}`],
          ['Image', category => category.image_url && <img className="admin-record-photo" src={category.image_url} alt="" loading="lazy" />],
          ['Name', category => category.name_label],
          ['Description', category => <span dir="auto">{category.description_label}</span>],
          ['Active services', category => category.services_count],
          ['Actions', category => (
            <div className="admin-record-actions">
              <CatalogEditor type="category" record={category} onComplete={retry} onSessionExpired={onSessionExpired} />
              <AdminAction label="Archive" title={`Archive ${category.name_label}?`} method="delete"
                url={`/api/admin/categories/${category.id}`} danger onComplete={retry} onSessionExpired={onSessionExpired} />
            </div>
          )],
        ]} />
      )}
    </AdminListing>
  )
}
