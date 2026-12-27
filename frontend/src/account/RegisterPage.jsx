import siteStyles from '../site/site.module.css'
import useSiteLanguage from '../shared/useSiteLanguage'
import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import useAdminQuery from '../admin/useAdminQuery'
import { registerAccount } from '../api/auth'
import PasswordField from './PasswordField'
import AdminIcon from '../admin/shared/AdminIcon'
import AccountEntryArtwork from './AccountEntryArtwork'
import { TechnicianApplicationFields } from './TechnicianApplicationForm'
import authStyles from '../App.module.css'
import accountEntryStyles from './account-entry.module.css'

const technician = 'technician'
const ignoreGuestSession = () => {}

const fields = [
  { name: 'first_name', label: 'First name', autoComplete: 'given-name', maxLength: 255 },
  { name: 'last_name', label: 'Last name', autoComplete: 'family-name', maxLength: 255 },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', maxLength: 255 },
  { name: 'phone', label: 'Phone number', type: 'tel', autoComplete: 'tel', maxLength: 16 },
]

export default function RegisterPage() {
  const { t, direction, language } = useSiteLanguage()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [accountType, setAccountType] = useState('customer')
  const [application, setApplication] = useState(null)
  const [dialogVersion, setDialogVersion] = useState(0)
  const dialog = useRef(null)
  const cities = useAdminQuery('/api/site/locations', ignoreGuestSession)

  function chooseAccountType(event) {
    const type = event.target.value
    setAccountType(type)
    if (type === technician) {
      dialog.current.showModal()
    } else {
      setApplication(null)
      setDialogVersion(version => version + 1)
    }
  }

  function cancelApplication() {
    if (!application) {
      setAccountType('customer')
      setDialogVersion(version => version + 1)
    }
    dialog.current.close()
  }

  function confirmApplication(event) {
    event.preventDefault()
    setApplication(new FormData(event.currentTarget))
    setErrors(previous => Object.fromEntries(Object.entries(previous).filter(([name]) => !name.startsWith('application'))))
    dialog.current.close()
  }

  async function submit(event) {
    event.preventDefault()
    const details = new FormData(event.currentTarget)
    if (details.get('password') !== details.get('password_confirmation')) {
      setErrors({ password_confirmation: [t('Passwords do not match.')] })
      event.currentTarget.elements.password_confirmation.focus()
      return
    }
    if (accountType === technician) {
      if (!application) {
        dialog.current.showModal()
        return
      }
      for (const [name, value] of application) details.append(`application[${name}]`, value)
    }
    setSaving(true)
    setErrors({})
    setError('')
    try {
      await registerAccount(details)
      navigate('/login', { replace: true, state: { registered: true, technicianRequested: accountType === technician, returnTo: state?.returnTo } })
    } catch (failure) {
      const { status, data } = failure.response ?? {}
      if (status === 422) {
        setErrors(data.errors ?? {})
        setError('Check the highlighted fields.')
        if (Object.keys(data.errors ?? {}).some(name => name.startsWith('application'))) dialog.current.showModal()
      } else {
        setError(status === 429 ? 'Too many attempts. Try again in a minute.' : 'Could not create your account. Try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  function errorProps(name) {
    return errors[name] ? { 'aria-invalid': true, 'aria-describedby': `register-${name}-error` } : {}
  }

  function fieldError(name) {
    return errors[name] && <small id={`register-${name}-error`} className={`${authStyles['auth-error']} ${accountEntryStyles['auth-error']}`}>{errors[name][0]}</small>
  }

  return (
    <div className={`${siteStyles['site-wrap']} ${accountEntryStyles['account-entry']}`} dir={direction} lang={language}>
      <AccountEntryArtwork register />
      <section className={`${authStyles['auth-card']} ${accountEntryStyles['auth-card']} ${siteStyles['auth-card']}`} aria-busy={saving}>
        <h1>{t('Create an account')}</h1>
        {error && <p className={`${authStyles['auth-error']} ${accountEntryStyles['auth-error']}`} role="alert">{t(error)}</p>}
        <form onSubmit={submit} className={accountEntryStyles['account-entry-grid']}>
          <fieldset className={accountEntryStyles.roles}>
            <legend>{t('Account type')}</legend>
            {['customer', technician].map(type => (
              <label key={type}>
                <input type="radio" name="account_type" value={type} checked={accountType === type} onChange={chooseAccountType} {...errorProps('account_type')} />
                <AdminIcon name={type === technician ? 'tool' : 'home'} size={19} />
                {type === technician ? (language === 'ar' ? 'فني' : 'Technician') : t('Customer')}
              </label>
            ))}
            {fieldError('account_type')}
          </fieldset>
          {fields.map(({ label, name, ...attributes }) => (
            <label key={name}>
              {t(label)}
              <input name={name} dir={attributes.type ? 'ltr' : undefined} {...attributes} {...errorProps(name)} required />
              {fieldError(name)}
            </label>
          ))}
          <label className={accountEntryStyles.compact}>
            {t('City')}
            <select name="location" autoComplete="address-level2" required disabled={cities.status !== 'ready'} {...errorProps('location')}>
              <option value="">{t(cities.status === 'loading' ? 'Loading cities…' : 'Select a city')}</option>
              {Object.entries(cities.data ?? {}).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            {fieldError('location')}
            {['error', 'forbidden'].includes(cities.status) && <button type="button" onClick={cities.retry}>{t('Reload cities')}</button>}
          </label>
          <label className={accountEntryStyles.compact}>
            {t('Area')}
            <input name="area" autoComplete="address-level3" maxLength={100} {...errorProps('area')} />
            {fieldError('area')}
          </label>
          <label className={accountEntryStyles.compact}>
            {t('Gender')}
            <select name="gender" required {...errorProps('gender')}>
              <option value="">{t('Select')}</option>
              <option value="male">{t('Male')}</option>
              <option value="female">{t('Female')}</option>
            </select>
            {fieldError('gender')}
          </label>
          {accountType === technician && <div className={`${accountEntryStyles['account-entry-wide']} ${accountEntryStyles['account-entry-status']}`}>
            <span>{t(application ? 'Technician details added.' : 'Technician details required.')}</span>
            <button type="button" className={accountEntryStyles['account-entry-secondary']} onClick={() => dialog.current.showModal()}>{t('Edit technician details')}</button>
          </div>}
          <PasswordField label={t('Password')} name="password" autoComplete="new-password" minLength={8} maxLength={72} required {...errorProps('password')} aria-describedby={errors.password ? 'register-password-error register-password-hint' : 'register-password-hint'}>
            <small id="register-password-hint">{t('Use at least 8 characters.')}</small>
            {fieldError('password')}
          </PasswordField>
          <PasswordField label={t('Confirm password')} name="password_confirmation" autoComplete="new-password" minLength={8} maxLength={72} required {...errorProps('password_confirmation')}>
            {fieldError('password_confirmation')}
          </PasswordField>
          <button className={`${siteStyles['site-button']} ${accountEntryStyles['account-entry-wide']}`} data-site-button="" type="submit" disabled={saving || cities.status !== 'ready'}>{t(saving ? 'Creating account…' : 'Create account')}</button>
        </form>
        <p className={accountEntryStyles.switcher}>{t('Already have an account?')} <Link className={`${authStyles['auth-link']} ${accountEntryStyles['auth-link']}`} to="/login" state={state}>{t('Sign in')}</Link></p>
      </section>
      <dialog ref={dialog} className={`${authStyles['auth-card']} ${accountEntryStyles['auth-card']} ${siteStyles['auth-card']} ${accountEntryStyles['account-entry-dialog']}`} aria-labelledby="technician-signup-title"
        onCancel={event => { event.preventDefault(); cancelApplication() }}>
        <button className={accountEntryStyles['account-entry-close']} type="button" onClick={cancelApplication} aria-label={t('Close')}>×</button>
        <h2 id="technician-signup-title">{t('Technician details')}</h2>
        <p>{t('We review your application before activating a technician account.')}</p>
        {errors.application && <p className={`${authStyles['auth-error']} ${accountEntryStyles['auth-error']}`} role="alert">{errors.application[0]}</p>}
        <form key={dialogVersion} onSubmit={confirmApplication} className={accountEntryStyles['account-entry-grid']}>
          <TechnicianApplicationFields requireCountry errors={Object.fromEntries(Object.entries(errors)
            .filter(([name]) => name.startsWith('application.')).map(([name, messages]) => [name.slice(12), messages]))} />
          <div className={`${accountEntryStyles['account-entry-wide']} ${accountEntryStyles['account-entry-dialog-actions']}`}>
            <button className={accountEntryStyles['account-entry-secondary']} type="button" onClick={cancelApplication}>{t('Cancel')}</button>
            <button className={siteStyles['site-button']} data-site-button="" type="submit">{t('Confirm technician details')}</button>
          </div>
        </form>
      </dialog>
    </div>
  )
}
