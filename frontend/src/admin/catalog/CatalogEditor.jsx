import { useAdminLocale } from '../adminLocale'
import { useId } from 'react'
import AdminAction from '../shared/AdminAction'
import recordsStyles from '../shared/records.module.css'

export default function CatalogEditor({ type, record, categories, onComplete, onSessionExpired }) {
  const { t } = useAdminLocale()
  const id = useId()
  const categoryEditor = type === 'category'
  const path = categoryEditor ? '/api/admin/categories' : '/api/admin/services'
  const action = record ? 'Edit' : 'Add'

  function prepare(form) {
    if (!form.get('image')?.size) form.delete('image')
    if (record) form.set('_method', 'PUT')
    return form
  }

  return (
    <AdminAction icon={record ? 'edit' : 'plus'} label={record ? t('Edit') : t(categoryEditor ? 'Add category' : 'Add service')} title={t(action + ' ' + type)} method="post"
      url={record ? `${path}/${record.id}` : path} formData={prepare}
      confirmLabel={t('Save')} onComplete={onComplete} onSessionExpired={onSessionExpired}>
      <div className={recordsStyles['admin-record-field']} data-admin-record-field="">
        <label htmlFor={id + '-name'}>{t('Name')}</label>
        <input id={id + '-name'} name="name" maxLength={255} required defaultValue={record?.name ?? ''} />
      </div>
      {!categoryEditor && (
        <div className={recordsStyles['admin-record-field']} data-admin-record-field="">
          <label htmlFor={id + '-category'}>{t('Category')}</label>
          <select id={id + '-category'} name="category_id" required defaultValue={record?.category_id ?? ''}>
            <option value="">{t('Choose a category')}</option>
            {categories.map(category => <option key={category.value} value={category.value}>{category.label}</option>)}
          </select>
        </div>
      )}
      <div className={recordsStyles['admin-record-field']} data-admin-record-field="">
        <label htmlFor={id + '-description'}>{t('Description')}</label>
        <textarea id={id + '-description'} name="description" rows={4} required
          maxLength={categoryEditor ? 1000 : undefined} defaultValue={record?.description ?? ''} />
      </div>
      <div className={recordsStyles['admin-record-field']} data-admin-record-field="">
        <label htmlFor={id + '-image'}>{t('Image (JPG, PNG or WebP, up to 2 MB)')}</label>
        <input id={id + '-image'} name="image" type="file" accept="image/jpeg,image/png,image/webp" required={!record} />
      </div>
    </AdminAction>
  )
}
