import { useAdminLocale } from '../adminLocale'
import AdminAction from '../shared/AdminAction'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'
import CatalogEditor from './CatalogEditor'
import recordsStyles from '../shared/records.module.css'

const fields = [
  { name: 'search', label: 'Search services', placeholder: 'Service, description, or category' },
  { name: 'category_id', label: 'Category', options: data => data?.categories ?? [] },
  { name: 'status', label: 'Status', options: ['active', 'inactive'] },
]

export default function ServicesPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  return (
    <AdminListing title={t('Services')} endpoint="/api/admin/services" fields={fields}
      onSessionExpired={onSessionExpired} headerAction={(data, retry) => (
        <CatalogEditor type="service" categories={data.categories} onComplete={retry} onSessionExpired={onSessionExpired} />
      )}>
      {({ data, retry }) => (
        <AdminTable label={t('Services')} rows={data.data} columns={[
          [t('Image'), service => service.image_url && <img className={recordsStyles['admin-record-photo']} src={service.image_url} alt="" loading="lazy" referrerPolicy="strict-origin" />],
          [t('Name'), service => service.name_label],
          [t('Category'), service => service.category_name],
          [t('Description'), service => <span dir="auto">{service.description_label}</span>],
          [t('Status'), service => service.is_active ? t('Active') : t('Inactive')],
          [t('Actions'), service => {
            const url = `/api/admin/services/${service.id}`
            const action = service.is_active ? 'Deactivate' : 'Activate'

            return (
              <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
                <CatalogEditor type="service" record={service} categories={data.categories}
                  onComplete={retry} onSessionExpired={onSessionExpired} />
                <AdminAction icon="power" label={t(action)} title={t('{action} {name}?', { action: t(action), name: service.name_label })} method="put" url={`${url}/status`}
                  data={{ is_active: !service.is_active }} onComplete={retry} onSessionExpired={onSessionExpired} />
                <AdminAction icon="archive" label={t('Archive')} title={t('Archive {name}?', { name: service.name_label })} method="delete" url={url}
                  danger onComplete={retry} onSessionExpired={onSessionExpired} />
              </div>
            )
          }],
        ]} />
      )}
    </AdminListing>
  )
}
