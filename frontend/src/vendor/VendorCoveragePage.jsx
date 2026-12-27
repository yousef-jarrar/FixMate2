import { useState } from 'react'
import { coverageUrl, saveCoverage } from '../api/technicians'
import useAdminQuery from '../admin/useAdminQuery'
import LocationMap from '../shared/LocationMap'
import LocationButton from '../shared/LocationButton'
import useAuth from '../useAuth'
import AdminIconAction from '../admin/shared/AdminIconAction'
import useSiteLanguage from '../shared/useSiteLanguage'
import recordsStyles from '../admin/shared/records.module.css'
import AdminIcon from '../admin/shared/AdminIcon'
import styles from './coverage.module.css'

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

  function changeAreas(next) {
    setAreas(next)
    setSaved(false)
    setError('')
  }

  function updatePosition(point) {
    setPosition(point)
    setSaved(false)
    setError('')
  }

  return <form className={styles.coverage} onSubmit={submit} aria-busy={busy}>
    <section className={styles.panel}>
      <div className={styles.row}>
        <h2>{t('Areas you serve')}</h2>
        <strong role="status"><bdi dir="ltr">{areas.length} / 20</bdi> {t('selected')}</strong>
      </div>
      <label className={styles.search}>
        <AdminIcon name="search" size={19} />
        <input type="search" aria-label={t('Search areas')} placeholder={t('Search areas')} value={search}
          onChange={event => setSearch(event.target.value)} />
      </label>
      {areas.length > 0 && <div className={styles.chips}>
        {areas.map(area => <button key={area} type="button" disabled={busy}
          aria-label={t('Remove area') + ' ' + (language === 'ar' ? area : data.areas[area])}
          onClick={() => changeAreas(areas.filter(key => key !== area))}>
          {language === 'ar' ? area : data.areas[area]}<AdminIcon name="close" size={14} />
        </button>)}
      </div>}
      <div className={styles.list}>
        {results.map(([key, name]) => <label key={key}><input type="checkbox" checked={areas.includes(key)}
          disabled={busy || (areas.length >= 20 && !areas.includes(key))}
          onChange={event => changeAreas(event.target.checked ? [...areas, key] : areas.filter(area => area !== key))} />{language === 'ar' ? key : name}</label>)}
        {results.length === 0 && <p>{t('No matching areas.')}</p>}
      </div>
    </section>
    <section className={styles.panel}>
      <h2>{t('Approximate work location')}</h2>
      <p>{t('Pin your public business area to appear in distance searches. Choose an approximate point near your business.')}</p>
      <LocationMap position={position} onPick={busy ? undefined : updatePosition} pinLabel={t('Approximate work location')} />
      <div className={styles.row}>
        <LocationButton onLocate={updatePosition} disabled={busy} />
        <AdminIconAction icon="clear" label="Clear location" showLabel onClick={() => updatePosition(null)} disabled={busy || !position} />
      </div>
    </section>
    <footer className={styles.actions}>
      {error ? <p role="alert">{t(error)}</p> : saved ? <strong role="status">{t('Coverage updated.')}</strong> :
        <p>{t('Choose up to 20 areas where you can take jobs.')}</p>}
      <AdminIconAction className={styles.save} icon="save" label="Save coverage" type="submit" showLabel disabled={busy} />
    </footer>
  </form>
}

export default function VendorCoveragePage() {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const query = useAdminQuery(coverageUrl, expireSession)
  return <>
    <header data-vendor-banner="" className={styles.intro}><span><AdminIcon name="pin" size={27} /></span><div><h1>{t('Service coverage')}</h1><p>{t('Coverage tells customers where you can visit and which quick requests you receive.')}</p></div></header>
    {query.status === 'loading' && <p role="status">{t('Loading your coverage.')}</p>}
    {query.httpStatus === 404 ? <p>{t('An approved technician profile is needed to set coverage.')}</p> : (
      query.status === 'error' && <div className={recordsStyles['admin-record-actions']} data-admin-record-actions=""><p role="alert">{t('Could not load coverage.')}</p><AdminIconAction icon="retry" label="Try again" onClick={query.retry} /></div>
    )}
    {query.data && <CoverageForm data={query.data} />}
  </>
}
