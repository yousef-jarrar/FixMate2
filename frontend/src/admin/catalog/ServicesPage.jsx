import AdminAction from '../shared/AdminAction'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'
import CatalogEditor from './CatalogEditor'

const fields = [
  { name: 'search', label: 'Search services', placeholder: 'Service, description, or category' },
  { name: 'category_id', label: 'Category', options: data => data?.categories ?? [] },
  { name: 'status', label: 'Status', options: ['active', 'inactive'] },
]

export default function ServicesPage({ onSessionExpired }) {
  return (
    <AdminListing title="Services" endpoint="/api/admin/services" fields={fields}
      onSessionExpired={onSessionExpired} headerAction={(data, retry) => (
        <CatalogEditor type="service" categories={data.categories} onComplete={retry} onSessionExpired={onSessionExpired} />
      )}>
      {({ data, retry }) => (
        <AdminTable label="Services" rows={data.data} columns={[
          ['Image', service => service.image_url && <img className="admin-record-photo" src={service.image_url} alt="" loading="lazy" referrerPolicy="strict-origin" />],
          ['Name', service => service.name_label],
          ['Category', service => service.category_name],
          ['Description', service => <span dir="auto">{service.description_label}</span>],
          ['Status', service => service.is_active ? 'Active' : 'Inactive'],
          ['Actions', service => {
            const url = `/api/admin/services/${service.id}`
            const action = service.is_active ? 'Deactivate' : 'Activate'

            return (
              <div className="admin-record-actions">
                <CatalogEditor type="service" record={service} categories={data.categories}
                  onComplete={retry} onSessionExpired={onSessionExpired} />
                <AdminAction label={action} title={`${action} ${service.name_label}?`} method="put" url={`${url}/status`}
                  data={{ is_active: !service.is_active }} onComplete={retry} onSessionExpired={onSessionExpired} />
                <AdminAction label="Archive" title={`Archive ${service.name_label}?`} method="delete" url={url}
                  danger onComplete={retry} onSessionExpired={onSessionExpired} />
              </div>
            )
          }],
        ]} />
      )}
    </AdminListing>
  )
}
