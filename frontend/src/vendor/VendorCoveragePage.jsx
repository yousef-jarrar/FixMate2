import { useState } from 'react'
import { coverageUrl, saveCoverage } from '../api/technicians'
import useAdminQuery from '../admin/useAdminQuery'
import LocationMap from '../shared/LocationMap'
import LocationButton from '../shared/LocationButton'
import useAuth from '../useAuth'
import AdminIconAction from '../admin/shared/AdminIconAction'
import useSiteLanguage from '../shared/useSiteLanguage'
import adminStyles from '../admin/admin.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import vendorAvailabilityStyles from './vendor-availability.module.css'
import vendorServicesStyles from './vendor-services.module.css'

function CoverageForm({ data }) {
  const { t, language } = useSiteLanguage()
  const profile = data.profile
  const [position, setPosition] = useState(profile.base_latitude == null || profile.base_longitude == null
    ? null : [Number(profile.base_latitude), Number(profile.base_longitude)])
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const { expireSession } = useAuth()
  const defaults = Object.entries(data.areas).filter(([key, name]) => profile.service_areas?.includes(key) || profile.service_areas?.includes(name)).map(([key]) => key)
  const [areas, setAreas] = useState(defaults)
  const [search, setSearch] = useState('')
  const term = search.trim().toLocaleLowerCase()
  const results = Object.entries(data.areas).filter(([key, name]) => key.includes(term) || name.toLocaleLowerCase().includes(term))

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setSaved(false)
    setError('')
    try {
      await saveCoverage({
        service_areas: areas, base_latitude: position?.[0] ?? null, base_longitude: position?.[1] ?? null,
      })
      setSaved(true)
    } catch (failure) {
      if ([401, 419].includes(failure.response?.status)) expireSession()
      else setError(Object.values(failure.response?.data?.errors ?? {}).flat()[0] || failure.response?.data?.message || 'Could not save coverage.')
    } finally {
      setBusy(false)
    }
  }

  return <form className={vendorServicesStyles['vendor-coverage-grid']} onSubmit={submit} aria-busy={busy}>
    <section className={`${adminStyles['dashboard-panel']} ${recordsStyles['admin-record-form']} ${vendorAvailabilityStyles['admin-record-form']}`} data-dashboard-panel="">
      <h2>{t('Areas you serve')}</h2>
      <p>{t('Choose up to 20 areas where you can take jobs.')}</p>
      <label className={recordsStyles['admin-record-field']} data-admin-record-field="">{t('Search areas')}<input value={search} onChange={event => setSearch(event.target.value)} /></label>
      <div className={vendorServicesStyles['vendor-coverage-selected']} role="status">
        <strong><bdi dir="ltr">{areas.length} / 20</bdi> {t('selected')}</strong>
        {areas.length > 0 && <ul>{areas.map(area => <li key={area}>{language === 'ar' ? area : data.areas[area]}</li>)}</ul>}
      </div>
      <div className={vendorServicesStyles['vendor-area-list']}>
        {results.map(([key, name]) => <label key={key}><input type="checkbox" checked={areas.includes(key)}
          disabled={busy || (areas.length >= 20 && !areas.includes(key))}
          onChange={event => setAreas(event.target.checked ? [...areas, key] : areas.filter(area => area !== key))} />{language === 'ar' ? key : name}</label>)}
        {results.length === 0 && <p>{t('No matching areas.')}</p>}
      </div>
    </section>
    <section className={`${adminStyles['dashboard-panel']} ${recordsStyles['admin-record-form']} ${vendorAvailabilityStyles['admin-record-form']}`} data-dashboard-panel="">
      <h2>{t('Approximate work location')}</h2>
      <p>{t('Pin your public business area to appear in distance searches. Choose an approximate point near your business.')}</p>
      <LocationMap position={position} onPick={busy ? undefined : setPosition} />
      {position && <p className={vendorServicesStyles['vendor-coverage-coordinates']}><bdi dir="ltr">{position[0].toFixed(3)}, {position[1].toFixed(3)}</bdi></p>}
      <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
        <LocationButton onLocate={setPosition} disabled={busy} />
        <AdminIconAction icon="clear" label="Clear location" onClick={() => setPosition(null)} disabled={busy || !position} />
        <AdminIconAction className={vendorServicesStyles['vendor-primary-action']} icon="save" label="Save coverage" type="submit" showLabel disabled={busy} />
      </div>
      {saved && <p role="status">{t('Coverage updated.')}</p>}
      {error && <p role="alert">{t(error)}</p>}
    </section>
  </form>
}

export default function VendorCoveragePage() {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const query = useAdminQuery(coverageUrl, expireSession)
  return <>
    <header className={adminStyles['dashboard-heading']} data-dashboard-heading=""><div><h1>{t('Service coverage')}</h1><p>{t('Coverage tells customers where you can visit and which quick requests you receive.')}</p></div></header>
    {query.status === 'loading' && <p role="status">{t('Loading your coverage.')}</p>}
    {query.httpStatus === 404 ? <p>{t('An approved technician profile is needed to set coverage.')}</p> : (
      query.status === 'error' && <div className={recordsStyles['admin-record-actions']} data-admin-record-actions=""><p role="alert">{t('Could not load coverage.')}</p><AdminIconAction icon="retry" label="Try again" onClick={query.retry} /></div>
    )}
    {query.data && <CoverageForm data={query.data} />}
  </>
}
