import useSiteLanguage from '../shared/useSiteLanguage'
import { useState } from 'react'
import AdminIconAction from '../admin/shared/AdminIconAction'
import useVendorRecords from './useVendorRecords'
import VendorRecords from './VendorRecords'

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function VendorAvailabilityPage() {
  const { t } = useSiteLanguage()
  const records = useVendorRecords('/api/vendor/availability')
  const [editing, setEditing] = useState(null)
  const [formKey, setFormKey] = useState(0)

  async function save(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    if (await records.change(editing ? 'patch' : 'post', editing?.id, fields)) {
      setEditing(null)
      setFormKey(key => key + 1)
    }
  }

  async function remove(window) {
    if (await records.change('delete', window.id) && editing?.id === window.id) setEditing(null)
  }

  const columns = [
    ['Day', window => <strong>{t(weekdays[window.day_of_week])}</strong>],
    ['From', window => <bdi>{window.start_time.slice(0, 5)}</bdi>],
    ['To', window => <bdi>{window.end_time.slice(0, 5)}</bdi>],
    ['Actions', window => (
      <div className="admin-record-actions">
        <AdminIconAction icon="edit" label="Edit hours" disabled={records.saving} onClick={() => setEditing(window)} />
        <AdminIconAction icon="archive" label="Remove hours" danger disabled={records.saving} onClick={() => remove(window)} />
      </div>
    )],
  ]

  return (
    <div aria-busy={records.saving}>
      <header className="dashboard-heading"><h1>{t("Availability")}</h1></header>
      {records.error && <p className="dashboard-message admin-record-error" role="alert">{records.error}</p>}
      <div className="vendor-services-columns">
        <section className="dashboard-panel admin-record-results">
          <h2>{t("Weekly hours")}</h2>
          <VendorRecords records={records} empty="You have no weekly hours yet." label="Availability" columns={columns} />
        </section>
        <section className="dashboard-panel">
          <h2>{t(editing ? 'Edit weekly hours' : 'Add weekly hours')}</h2>
          <form className="admin-record-form" key={editing?.id ?? `new-${formKey}`} onSubmit={save}>
            <label className="admin-record-field">{t("Day")}
              <select name="day_of_week" defaultValue={editing?.day_of_week ?? ''} required>
                <option value="">{t("Select a day")}</option>
                {weekdays.map((day, index) => <option key={day} value={index}>{t(day)}</option>)}
              </select>
            </label>
            <label className="admin-record-field">{t("Start time")} <input name="start_time" type="time" defaultValue={editing?.start_time.slice(0, 5)} required /></label>
            <label className="admin-record-field">{t("End time")} <input name="end_time" type="time" defaultValue={editing?.end_time.slice(0, 5)} required /></label>
            <div className="admin-record-actions">
              <AdminIconAction icon={editing ? 'save' : 'plus'} type="submit" disabled={records.saving} label={editing ? 'Save changes' : 'Add hours'} />
              {editing && <AdminIconAction icon="close" label="Cancel" onClick={() => setEditing(null)} disabled={records.saving} />}
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}
