import { useId, useState } from 'react'
import { label } from './adminDisplay'

export default function AdminFilters({ fields, filters, data, onApply }) {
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
    <form className="dashboard-panel admin-record-filters" role="search" aria-label="Filters" onSubmit={submit}>
      {fields.map(field => {
        const { name, type = 'search', min, maxLength, options, placeholder } = field
        const value = draft[name] ?? ''
        const input = { id: id + name, name, value, onChange: event => setDraft(previous => ({ ...previous, [name]: event.target.value })) }
        const choices = typeof options === 'function' ? options(data) : options

        return (
          <div className="admin-record-field" key={name}>
            <label htmlFor={input.id}>{field.label}</label>
            {choices ? (
              <select {...input}>
                <option value="">All</option>
                {value && !choices.some(choice => String(choice.value ?? choice) === value) && <option value={value}>{value}</option>}
                {choices.map(choice => {
                  const option = choice.value ?? choice
                  return <option key={option} value={option}>{choice.label ?? label(choice)}</option>
                })}
              </select>
            ) : <input {...input} type={type} min={min} maxLength={maxLength} placeholder={placeholder} />}
          </div>
        )
      })}
      <div className="admin-record-actions">
        <button className="dashboard-primary" type="submit">Apply filters</button>
        <button type="button" onClick={() => {
          setDraft({})
          onApply(new URLSearchParams())
        }}>Clear</button>
      </div>
    </form>
  )
}
