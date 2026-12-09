import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'

export default function VendorActivitySearch({ label, filters, onSearch, showReadStatus = false }) {
  const { t } = useSiteLanguage()

  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = [...new FormData(form)].map(([name, value]) => [name, value.trim()])
    const { from, to } = Object.fromEntries(values)
    if (from && to && from > to) {
      form.elements.to.setCustomValidity(t('The end date must be on or after the start date.'))
      form.elements.to.reportValidity()
      return
    }

    onSearch(Object.fromEntries(values.filter(([, value]) => value)))
  }

  function clearDateError(event) {
    event.currentTarget.elements.to.setCustomValidity('')
  }

  return <form key={JSON.stringify(filters)} role="search" aria-label={t(label)} className="vendor-activity-search"
    onSubmit={submit} onInput={clearDateError}>
    <label className="vendor-activity-keyword">
      <AdminIcon name="search" size={18} />
      <input name="search" type="search" aria-label={t(label)} placeholder={t(label)} defaultValue={filters.search ?? ''} maxLength={100} />
    </label>
    <div className="vendor-activity-filters">
      <label className="admin-record-field">{t('From date')}
        <input name="from" type="date" defaultValue={filters.from ?? ''} />
      </label>
      <label className="admin-record-field">{t('To date')}
        <input name="to" type="date" defaultValue={filters.to ?? ''} />
      </label>
      {showReadStatus && <label className="admin-record-field">{t('Read status')}
        <select name="status" defaultValue={filters.status ?? ''}>
          <option value="">{t('All notifications')}</option>
          <option value="read">{t('Read notifications')}</option>
          <option value="unread">{t('Unread notifications')}</option>
        </select>
      </label>}
    </div>
    <div className="vendor-activity-filter-actions">
      <button type="submit">{t('Apply filters')}</button>
      {Object.keys(filters).length > 0 && <button type="reset" onClick={() => onSearch({})}>{t('Clear filters')}</button>}
    </div>
  </form>
}
