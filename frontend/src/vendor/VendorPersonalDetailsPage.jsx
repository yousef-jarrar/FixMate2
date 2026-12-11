import recordsStyles from '../admin/shared/records.module.css'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getTechnicianProfile, saveTechnicianProfile } from '../api/profiles'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'
import VendorProfileHeader, { VendorAvatar } from './VendorProfileHeader'
import useVendorProfile from './useVendorProfile'
import vendorProfileStyles from './vendor-profile.module.css'

const fields = [
  ['first_name', 'First name', 'text', 'given-name'],
  ['last_name', 'Last name', 'text', 'family-name'],
  ['email', 'Email address', 'email', 'email'],
  ['phone', 'Phone number', 'tel', 'tel'],
  ['location', 'City', 'text', 'address-level2'],
  ['area', 'Area (optional)', 'text', 'address-level3'],
]
const photoTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

function PersonalDetailsForm({ initialProfile, expireSession, updateUser }) {
  const { t } = useSiteLanguage()
  const [saved, setSaved] = useState(initialProfile)
  const [values, setValues] = useState(initialProfile)
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [updated, setUpdated] = useState(false)
  const [errors, setErrors] = useState({})
  const fileInput = useRef(null)
  const emailChanged = values.email.trim().toLowerCase() !== saved.email.toLowerCase()
  const dirty = Boolean(photo) || fields.some(([name]) => (values[name] ?? '') !== (saved[name] ?? ''))

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  function selectPhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!photoTypes.has(file.type) || file.size > 5 * 1024 * 1024) {
      clearPhotoSelection()
      setErrors(current => ({ ...current, photo: [t('Choose a JPG, PNG or WebP image up to 5 MB.')] }))
      return
    }
    setErrors(current => ({ ...current, photo: undefined }))
    setPhoto(file)
    setPreview(URL.createObjectURL(file))
    setUpdated(false)
  }

  function clearPhotoSelection() {
    fileInput.current.value = ''
    setPhoto(null)
    setPreview(null)
  }

  async function submit(event) {
    event.preventDefault()
    if (busy || !dirty) return
    const form = event.currentTarget
    const data = new FormData(form)
    if (photo) data.set('photo', photo)
    else data.delete('photo')
    setBusy(true)
    setUpdated(false)
    setErrors({})
    try {
      let result = await saveTechnicianProfile(data)
      if (!result?.email) {
        // The local PHP server can emit an upload notice before the JSON response.
        result = await getTechnicianProfile()
        if (!result?.email || (photo && (!result.photo_url || result.photo_url === saved.photo_url))
          || fields.some(([name]) => String(result[name] ?? '') !== String(data.get(name) ?? '').trim())) {
          throw new Error('Could not verify the saved profile.')
        }
      }
      setSaved(result)
      setValues(result)
      clearPhotoSelection()
      updateUser({ first_name: result.first_name, last_name: result.last_name, email: result.email, profile_photo_url: result.photo_url })
      setUpdated(true)
    } catch (failure) {
      if ([401, 419].includes(failure.response?.status)) expireSession()
      else setErrors(failure.response?.data?.errors ?? { form: ['Could not save your profile.'] })
    } finally {
      setBusy(false)
    }
  }

  return <form className={vendorProfileStyles['technician-personal-form']} onSubmit={submit} aria-busy={busy}>
    <section className={`${vendorProfileStyles['technician-account-panel']} ${vendorProfileStyles['technician-photo-panel']}`} aria-labelledby="technician-photo-title">
      <h2 id="technician-photo-title">{t('Technician photo')}</h2>
      <div className={vendorProfileStyles['technician-photo-preview']}><VendorAvatar profile={values} src={photo ? preview : saved.photo_url} /></div>
      <p>{t('Your photo appears on your public technician profile when it is published.')}</p>
      <div className={vendorProfileStyles['technician-photo-actions']}>
        <label className={`${vendorProfileStyles['technician-account-secondary']} ${vendorProfileStyles['technician-upload']}`}>
          <input ref={fileInput} type="file" name="photo" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} disabled={busy} />
          <AdminIcon name="image" size={18} />{t(saved.photo_url || photo ? 'Change photo' : 'Add photo')}
        </label>
        {photo && <button className={vendorProfileStyles['technician-photo-clear']} type="button" onClick={clearPhotoSelection} disabled={busy}>{t('Cancel photo selection')}</button>}
      </div>
      <small>{t('JPG, PNG or WebP · up to 5 MB')}</small>
      {errors.photo && <small className={vendorProfileStyles['technician-form-error']} role="alert">{errors.photo[0]}</small>}
    </section>
    <section className={`${vendorProfileStyles['technician-account-panel']} technician-details-panel`} aria-labelledby="technician-details-title">
      <div className={vendorProfileStyles['technician-account-section-title']}><h2 id="technician-details-title">{t('Edit personal details')}</h2></div>
      <div className={vendorProfileStyles['technician-personal-fields']}>
        {fields.map(([name, label, type, autoComplete]) => <label className={recordsStyles['admin-record-field']} data-admin-record-field="" key={name}>{t(label)}
          <input name={name} type={type} autoComplete={autoComplete} dir={['tel', 'email'].includes(type) ? 'ltr' : 'auto'}
            value={values[name] ?? ''} required={name !== 'area'} disabled={busy}
            maxLength={name === 'email' ? 255 : name === 'phone' ? 16 : 100}
            aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? 'technician-error-' + name : undefined}
            onChange={event => { setValues({ ...values, [name]: event.target.value }); setUpdated(false) }} />
          {errors[name] && <small id={'technician-error-' + name} className={vendorProfileStyles['technician-form-error']}>{errors[name][0]}</small>}
        </label>)}
        {emailChanged && <label className={`${recordsStyles['admin-record-field']} ${vendorProfileStyles['technician-password-field']}`} data-admin-record-field="">{t('Current password to change email')}
          <input name="current_password" type="password" autoComplete="current-password" required disabled={busy} />
          {errors.current_password && <small className={vendorProfileStyles['technician-form-error']}>{errors.current_password[0]}</small>}
        </label>}
      </div>
      <div className={vendorProfileStyles['technician-form-footer']}>
        <button type="submit" className={vendorProfileStyles['technician-account-primary']} disabled={busy || !dirty}>
          <AdminIcon name="save" size={18} />{t(busy ? 'Saving…' : 'Save changes')}
        </button>
        {updated && <span className={vendorProfileStyles['technician-form-success']} role="status">{t('Profile updated.')}</span>}
        {errors.form && <span className={vendorProfileStyles['technician-form-error']} role="alert">{t(errors.form[0])}</span>}
        {Object.keys(errors).some(key => key !== 'form' && key !== 'photo') && <span className={vendorProfileStyles['technician-form-error']} role="alert">{t('Check the highlighted fields.')}</span>}
      </div>
    </section>
  </form>
}

export default function VendorPersonalDetailsPage() {
  const { t } = useSiteLanguage()
  const { user, query, expireSession, updateUser } = useVendorProfile()
  const profile = query.latestData?.data
  return <div className={vendorProfileStyles['technician-account']}>
    <VendorProfileHeader profile={{ ...profile, ...user, photo_url: user.profile_photo_url ?? profile?.photo_url }} title="Personal details">
      <Link className={vendorProfileStyles['technician-account-secondary']} to="/vendor/account">{t('Back to account')}</Link>
    </VendorProfileHeader>
    {!profile && query.status === 'loading' && <p role="status">{t('Loading account details.')}</p>}
    {!profile && query.status === 'error' && <p role="alert">{t('Could not load account details.')} <button type="button" onClick={query.retry}>{t('Try again')}</button></p>}
    {profile && <PersonalDetailsForm initialProfile={profile} expireSession={expireSession} updateUser={updateUser} />}
  </div>
}
