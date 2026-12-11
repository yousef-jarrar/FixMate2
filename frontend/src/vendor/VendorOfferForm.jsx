import { useRef, useState } from 'react'
import AdminIconAction from '../admin/shared/AdminIconAction'
import useAdminQuery from '../admin/useAdminQuery'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import adminStyles from '../admin/admin.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import vendorAvailabilityStyles from './vendor-availability.module.css'
import vendorServicesStyles from './vendor-services.module.css'

export default function VendorOfferForm({ offer, service, suggestion = false, saving, onSave, onCancel }) {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const categories = useAdminQuery(suggestion ? '/api/site/categories' : null, expireSession)
  const categoryOptions = categories.data?.categories ?? []
  const revising = Boolean(suggestion && offer)
  const [categoryId, setCategoryId] = useState(String(offer?.category_id ?? ''))
  const selectedCategoryId = categoryOptions.some(category => String(category.id) === categoryId) ? categoryId : ''
  const photo = useRef(null)
  const [selectedPhoto, setSelectedPhoto] = useState(false)
  const [photoError, setPhotoError] = useState('')

  function choosePhoto(event) {
    const file = event.target.files[0]
    setSelectedPhoto(Boolean(file))
    setPhotoError(file?.size > 2 * 1024 * 1024 ? 'The photo is too large. Choose a photo up to 2 MB.' : '')
  }

  function removePhoto() {
    photo.current.value = ''
    setSelectedPhoto(false)
    setPhotoError('')
  }

  function submitOffer(event) {
    event.preventDefault()
    if (photoError) return
    const fields = new FormData(event.currentTarget)
    if (!fields.get('image')?.name) fields.delete('image')
    onSave(fields)
  }

  return (
    <form className={`${recordsStyles['admin-record-form']} ${vendorAvailabilityStyles['admin-record-form']}`} onSubmit={submitOffer}>
      {suggestion ? <>
        {revising && offer.rejection_reason && <div className={adminStyles['dashboard-message']} data-dashboard-message="">
          <strong>{t('Rejection reason')}</strong>
          <p dir="auto">{offer.rejection_reason}</p>
        </div>}
        <p className={vendorServicesStyles['vendor-selected-service']}>{t('The service will be available after admin approval.')}</p>
        <label className={recordsStyles['admin-record-field']} data-admin-record-field="">
          {t('Service name')}
          <input autoFocus name="name" maxLength={255} defaultValue={offer?.suggestion_name ?? ''} required />
        </label>
        <label className={recordsStyles['admin-record-field']} data-admin-record-field="">
          {t('Category')}
          <select name="category_id" value={selectedCategoryId} onChange={event => setCategoryId(event.target.value)} required disabled={!categoryOptions.length}>
            <option value="" disabled>{t(categories.status === 'loading' ? 'Loading categories.' : 'Choose a category')}</option>
            {categoryOptions.map(category => <option value={category.id} key={category.id}>{category.name}</option>)}
          </select>
        </label>
        {categories.status === 'ready' && !categoryOptions.length && <p role="status">{t('No categories available.')}</p>}
        {['error', 'forbidden'].includes(categories.status) && <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
          <p role="alert">{t('Categories are temporarily unavailable.')}</p>
          <AdminIconAction icon="retry" label="Try again" onClick={categories.retry} />
        </div>}
      </> : <p className={vendorServicesStyles['vendor-selected-service']} dir="auto">{offer?.name ?? service.name}</p>}
      <label className={recordsStyles['admin-record-field']} data-admin-record-field="">
        {t('Price (JOD)')}
        <input autoFocus={!suggestion} name="price" type="number" min="0.01" max="99999999.99" step="0.01" defaultValue={offer?.price} required />
      </label>
      <label className={recordsStyles['admin-record-field']} data-admin-record-field="">
        {t(suggestion ? 'Duration in minutes' : 'Duration in minutes (optional)')}
        <input name="duration_minutes" type="number" min="5" max="1440" defaultValue={offer?.duration_minutes ?? ''} required={suggestion} />
      </label>
      <label className={recordsStyles['admin-record-field']} data-admin-record-field="">
        {t('Description')}
        <textarea name="description" rows={3} maxLength={3000} defaultValue={offer?.description ?? ''} required />
      </label>
      <label className={recordsStyles['admin-record-field']} data-admin-record-field="">
        {t(revising ? 'Replace photo (optional)' : suggestion ? 'Service photo' : 'Offer photo (optional)')}
        {revising && offer.image_url && <img className={vendorServicesStyles['vendor-offer-image']} src={offer.image_url} alt={t('Current service photo')} />}
        <input ref={photo} name="image" type="file" accept="image/jpeg,image/png,image/webp" disabled={saving} required={suggestion && !revising}
          onChange={choosePhoto} aria-describedby="offer-photo-hint" aria-invalid={Boolean(photoError)} />
        <small id="offer-photo-hint">{t(suggestion ? 'JPG, PNG or WebP, up to 2 MB.' : 'JPG, PNG or WebP, up to 2 MB. The offer can be published without a photo.')}</small>
      </label>
      {photoError && <p className={recordsStyles['admin-record-error']} role="alert">{t(photoError)}</p>}
      {selectedPhoto && <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
        <AdminIconAction icon="close" disabled={saving} onClick={removePhoto} label="Remove photo" showLabel />
      </div>}
      <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
        <AdminIconAction icon="save" type="submit" className={vendorServicesStyles['vendor-primary-action']} disabled={saving || Boolean(photoError) || (suggestion && !categoryOptions.length)}
          label={revising ? 'Resubmit for review' : suggestion ? 'Send for review' : offer ? 'Save changes' : 'Publish offer'} showLabel />
        <AdminIconAction icon="close" disabled={saving} onClick={onCancel} label="Cancel" showLabel />
      </div>
    </form>
  )
}
