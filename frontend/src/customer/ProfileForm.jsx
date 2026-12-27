import styles from './profile.module.css'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { changeCustomerPassword, saveCustomerProfile } from '../api/profiles'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import adminStyles from '../admin/admin.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'
import vendorAvailabilityStyles from '../vendor/vendor-availability.module.css'

const fields = [
  ['first_name', 'First name', 'text', 'given-name'],
  ['last_name', 'Last name', 'text', 'family-name'],
  ['email', 'Email', 'email', 'email'],
  ['phone', 'Phone number', 'tel', 'tel'],
  ['location', 'City', 'text', 'address-level2'],
  ['area', 'Area', 'text', 'address-level3'],
]

export default function ProfileForm({ profile, onSaved }) {
  const { t } = useSiteLanguage()
  const { expireSession, updateUser } = useAuth()
  const details = profile
  const [preview, setPreview] = useState('')
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
  const [email, setEmail] = useState(profile.email)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const emailChanged = email.trim().toLowerCase() !== details.email.toLowerCase()

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    setBusy(true)
    setErrors({})
    try {
      const fields = new FormData(form)
      if (!fields.get('photo')?.size) fields.delete('photo')
      const updated = await saveCustomerProfile(fields)
      if (!updated?.email) throw new Error('Unexpected profile response.')
      updateUser({ first_name: updated.first_name, last_name: updated.last_name, email: updated.email, profile_photo_url: updated.photo_url })
      onSaved(updated)
    } catch (failure) {
      const response = failure.response
      if ([401, 419].includes(response?.status)) expireSession()
      else setErrors(response?.data?.errors ?? { form: ['Could not save your profile.'] })
    } finally {
      setBusy(false)
    }
  }

  return <form className={`${adminStyles['dashboard-panel']} ${recordsStyles['admin-record-form']} ${vendorAvailabilityStyles['admin-record-form']} site-account-form`} data-dashboard-panel="" onSubmit={submit} aria-busy={busy}>
    <div className={siteStyles['site-profile-photo']}>
      {preview || details.photo_url ? <img src={preview || details.photo_url} alt="" /> : <span aria-hidden="true">{details.first_name[0]}</span>}
      <label className={recordsStyles['admin-record-field']} data-admin-record-field="">{t('Profile photo')}
        <b className={styles.choose}>{t('Choose photo')}</b>
        <input type="file" name="photo" className={styles.file} onChange={event => {
          const file = event.target.files[0]
          setPreview(file ? URL.createObjectURL(file) : '')
        }} accept="image/jpeg,image/png,image/webp" disabled={busy} />
        {errors.photo && <small role="alert">{errors.photo[0]}</small>}
      </label>
    </div>
    <div className={siteStyles['site-profile-fields']}>
      {fields.map(([name, label, type, autoComplete]) => <label className={recordsStyles['admin-record-field']} data-admin-record-field="" key={name}>{t(label)}
        <input name={name} type={type} autoComplete={autoComplete} maxLength={name === 'email' ? 255 : 100} disabled={busy} required
          {...(name === 'email' ? { value: email, onChange: event => setEmail(event.target.value) } : { defaultValue: details[name] ?? '' })} />
        {errors[name] && <small role="alert">{errors[name][0]}</small>}
      </label>)}
      {emailChanged && <label className={recordsStyles['admin-record-field']} data-admin-record-field="">{t('Current password to change email')}
        <input type="password" name="current_password" autoComplete="current-password" required disabled={busy} />
        {errors.current_password && <small role="alert">{errors.current_password[0]}</small>}
      </label>}
    </div>
    {errors.form && <p role="alert">{t(errors.form[0])}</p>}
    <div className={siteStyles['site-actions']}>
      <button className={siteStyles['site-button']} data-site-button="" disabled={busy}>{t(busy ? 'Saving…' : 'Save changes')}</button>
      <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to="/technician-application">{t('Technician application')}</Link>
    </div>
  </form>
}

export function PasswordForm({ onSaved }) {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    if (fields.password !== fields.password_confirmation) return setError('Passwords do not match.')
    setBusy(true)
    setError('')
    try {
      await changeCustomerPassword(fields)
      onSaved()
    } catch (failure) {
      const response = failure.response
      if ([401, 419].includes(response?.status)) expireSession()
      else if (response?.data?.errors?.current_password) setError('Incorrect current password.')
      else if (response?.status === 422) setError('Choose a different password of at least 8 characters and at most 72 bytes.')
      else setError('Could not change password. Try again later.')
    } finally {
      setBusy(false)
    }
  }
  return <form onSubmit={submit} aria-busy={busy}>
    {[['current_password', 'Current password'], ['password', 'New password'], ['password_confirmation', 'Confirm password']].map(([name, label]) =>
      <label key={name} className={recordsStyles['admin-record-field']} data-admin-record-field="">{t(label)}
        <input type="password" required name={name} disabled={busy} minLength={name === 'current_password' ? 1 : 8}
          autoComplete={name === 'current_password' ? 'current-password' : 'new-password'} />
      </label>)}
    {error && <p role="alert">{t(error)}</p>}
    <button className={siteStyles['site-button']} data-site-button="" disabled={busy}>{t(busy ? 'Saving…' : 'Change password')}</button>
  </form>
}
