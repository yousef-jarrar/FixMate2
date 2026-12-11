import { useAdminLocale } from '../adminLocale'
import AdminAction from '../shared/AdminAction'
import AdminListing from '../shared/AdminListing'
import AdminTable from '../shared/AdminTable'
import CatalogEditor from './CatalogEditor'
import recordsStyles from '../shared/records.module.css'

const fields = [{ name: 'q', label: 'Search categories', maxLength: 100 }]

export default function CategoriesPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  return (
    <AdminListing title={t('Categories')} endpoint="/api/admin/categories" fields={fields}
      onSessionExpired={onSessionExpired} headerAction={(_data, retry) => (
        <CatalogEditor type="category" onComplete={retry} onSessionExpired={onSessionExpired} />
      )}>
      {({ data, retry }) => (
        <AdminTable label={t('Categories')} rows={data.data} columns={[
          [t('ID'), category => `#${category.id}`],
          [t('Image'), category => category.image_url && <img className={recordsStyles['admin-record-photo']} src={category.image_url} alt="" loading="lazy" />],
          [t('Name'), category => category.name_label],
          [t('Description'), category => <span dir="auto">{category.description_label}</span>],
          [t('Active services'), category => category.services_count],
          [t('Actions'), category => (
            <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
              <CatalogEditor type="category" record={category} onComplete={retry} onSessionExpired={onSessionExpired} />
              <AdminAction icon="archive" label={t('Archive')} title={t('Archive {name}?', { name: category.name_label })} method="delete"
                url={`/api/admin/categories/${category.id}`} danger onComplete={retry} onSessionExpired={onSessionExpired} />
            </div>
          )],
        ]} />
      )}
    </AdminListing>
  )
}
