import { useAdminLocale } from '../adminLocale'
import AdminIconAction from './AdminIconAction'
import { useId, useState } from 'react'
import { label } from './adminDisplay'
import adminStyles from '../admin.module.css'
import recordsStyles from './records.module.css'

export default function AdminFilters({ fields, filters, data, onApply }) {
  const { t } = useAdminLocale()
  const id = useId()
  const [draft, setDraft] = useState(Object.fromEntries(filters))

  function submit(event) {
    event.preventDefault()
    const values = new URLSearchParams()
    for (const field of fields) {
      const value = draft[field.name]?.trim()
      if (value) values.set(field.name, value)
    }
    onApply(values)
  }

  return (
    <form className={`${adminStyles['dashboard-panel']} ${recordsStyles['admin-record-filters']}`} data-dashboard-panel="" role="search" aria-label={t('Filters')} onSubmit={submit}>
      {fields.map(field => {
        const { name, type = 'search', min, maxLength, options, placeholder } = field
        const value = draft[name] ?? ''
        const input = { id: id + name, name, value, onChange: event => setDraft(previous => ({ ...previous, [name]: event.target.value })) }
        const choices = typeof options === 'function' ? options(data) : options

        return (
          <div className={recordsStyles['admin-record-field']} data-admin-record-field="" key={name}>
            <label htmlFor={input.id}>{t(field.label)}</label>
            {choices ? (
              <select {...input}>
                <option value="">{t('All')}</option>
                {value && !choices.some(choice => String(choice.value ?? choice) === value) && <option value={value}>{value}</option>}
                {choices.map(choice => {
                  const option = choice.value ?? choice
                  return <option key={option} value={option}>{t(choice.label ?? label(choice))}</option>
                })}
              </select>
            ) : <input {...input} type={type} min={min} maxLength={maxLength} placeholder={placeholder && t(placeholder)} />}
          </div>
        )
      })}
      <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
        <AdminIconAction icon="filter" label="Apply filters" type="submit" />
        <AdminIconAction icon="clear" label="Clear" onClick={() => {
          setDraft({})
          onApply(new URLSearchParams())
        }} />
      </div>
    </form>
  )
}
