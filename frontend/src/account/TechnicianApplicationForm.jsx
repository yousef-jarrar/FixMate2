import useSiteLanguage from '../shared/useSiteLanguage'
import { useState } from 'react'
import useAuth from '../useAuth'
import useAdminQuery from '../admin/useAdminQuery'
import accountEntryStyles from './account-entry.module.css'
import authStyles from '../App.module.css'

export default function TechnicianApplicationForm({ onSubmit, saving, errors }) {
  const { t } = useSiteLanguage()
  return (
    <form onSubmit={onSubmit} encType="multipart/form-data">
      <TechnicianApplicationFields errors={errors} />
      <button type="submit" disabled={saving}>{t(saving ? 'Submitting…' : 'Submit application')}</button>
    </form>
  )
}

export function TechnicianApplicationFields({ errors, requireCountry = false }) {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const trades = useAdminQuery('/api/site/technician-trades', expireSession)
  const [nationality, setNationality] = useState('')
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Amman', dateStyle: 'short' }).format(new Date())

  function fieldError(name) {
    return errors[name] && <small id={`${name}-error`} className={`${authStyles['auth-error']} ${accountEntryStyles['auth-error']}`}>{errors[name][0]}</small>
  }

  function errorProps(name) {
    return errors[name] ? { 'aria-invalid': true, 'aria-describedby': `${name}-error` } : {}
  }

  return (
    <>
      <label>
        {t("Nationality")}
        <select name="nationality" value={nationality} onChange={event => setNationality(event.target.value)} required {...errorProps('nationality')}>
          <option value="">{t("Select nationality")}</option>
          <option value="jordanian">{t("Jordanian")}</option>
          <option value="non_jordanian">{t("Non-Jordanian")}</option>
        </select>
        {fieldError('nationality')}
      </label>
      {nationality === 'jordanian' && (
        <label>
          {t("National number (10 digits)")}
          <input name="national_number" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} autoComplete="off" required {...errorProps('national_number')} />
          {fieldError('national_number')}
        </label>
      )}
      {nationality === 'non_jordanian' && (
        <>
          <label>
            {t('Country of origin')}
            <input name="country_of_origin" maxLength={100} required={requireCountry} {...errorProps('country_of_origin')} />
            {fieldError('country_of_origin')}
          </label>
          <label>
            {t("Work permit (PDF, JPEG or PNG, up to 5 MB)")}
            <input name="work_permit" type="file" accept=".pdf,.jpg,.jpeg,.png" required {...errorProps('work_permit')} />
            {fieldError('work_permit')}
          </label>
          <label>
            {t("Work permit expiry date")}
            <input name="permit_expiry_date" type="date" min={today} required {...errorProps('permit_expiry_date')} />
            {fieldError('permit_expiry_date')}
          </label>
        </>
      )}
      <label>
        {t("Type of work")}
        {trades.status === 'error'
          ? <input name="work_type" maxLength={255} required {...errorProps('work_type')} />
          : <select name="work_type" defaultValue="" required {...errorProps('work_type')}>
            <option value="">{t('Choose a specialty')}</option>
            {(trades.latestData?.data ?? []).map(trade => <option key={trade.value} value={trade.value}>{trade.label}</option>)}
          </select>}
        {fieldError('work_type')}
      </label>
      <label>
        {t("Years of experience")}
        <input name="experience_years" type="number" min={0} max={80} required {...errorProps('experience_years')} />
        {fieldError('experience_years')}
      </label>
      <label>
        {t("Tell us about your experience")}
        <textarea name="bio" rows={3} maxLength={2000} required {...errorProps('bio')} />
        {fieldError('bio')}
      </label>
    </>
  )
}
