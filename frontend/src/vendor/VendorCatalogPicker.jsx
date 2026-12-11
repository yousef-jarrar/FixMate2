import useSiteLanguage from '../shared/useSiteLanguage'
import { useId, useState } from 'react'
import AdminIconAction from '../admin/shared/AdminIconAction'
import RecordPagination from '../shared/RecordPagination'
import useVendorListing from './useVendorListing'
import recordsStyles from '../admin/shared/records.module.css'
import vendorServicesStyles from './vendor-services.module.css'

export default function VendorCatalogPicker({ revision, onSelect }) {
  const { t } = useSiteLanguage()
  const inputId = useId()
  const [page, setPage] = useState(1)
  const [retry, setRetry] = useState(0)
  const result = useVendorListing('/api/vendor/catalog-services?include_unavailable=1', page, '', revision + ':' + retry)
  const services = result.items ?? []

  function chooseService(event) {
    const service = services.find(item => String(item.id) === event.target.value)
    if (service && !service.has_existing_offer) onSelect(service)
  }

  return (
    <div className="vendor-catalog">
      <label className={recordsStyles['admin-record-field']} data-admin-record-field="" htmlFor={inputId}>
        {t("Catalog service")}
        <select autoFocus id={inputId} value="" onChange={chooseService} disabled={result.loading || !services.length}>
          <option value="" disabled>{result.loading ? 'Loading services…' : 'Choose a service'}</option>
          {services.map(service => (
            <option key={service.id} value={service.id} disabled={service.has_existing_offer}>
              {service.name} · {service.category_name}{service.has_existing_offer ? ' · Already added' : ''}
            </option>
          ))}
        </select>
      </label>
      {result.error && <div className={vendorServicesStyles['vendor-catalog-message']}><p role="alert">{result.error}</p>
        <AdminIconAction icon="retry" label="Try again" onClick={() => setRetry(value => value + 1)} /></div>}
      {result.items?.length === 0 && <p className={vendorServicesStyles['vendor-catalog-message']} role="status">{t("The catalog has no approved services yet.")}</p>}
      {services.length > 0 && services.every(service => service.has_existing_offer) && (
        <p className={vendorServicesStyles['vendor-catalog-message']} role="status">{t("Services on this page already have an offer.")}</p>
      )}
      <RecordPagination pagination={result.pagination} label="Catalog pages" onPageChange={setPage} />
    </div>
  )
}
