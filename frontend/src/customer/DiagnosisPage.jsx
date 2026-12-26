import { useEffect, useId, useRef, useState } from 'react'
import { diagnosisAreasUrl, runDiagnosis } from '../api/diagnosis'
import useAuth from '../useAuth'
import useAdminQuery from '../admin/useAdminQuery'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'
import LocationMap from '../shared/LocationMap'
import DiagnosisResults, { DiagnosisOffers } from './DiagnosisResults'
import diagnosisStyles from '../site/diagnosis.module.css'
import homeSectionsStyles from '../site/home-sections.module.css'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'

const photoTypes = ['image/jpeg', 'image/png', 'image/webp']

export default function DiagnosisPage() {
  const { t, language } = useSiteLanguage()
  const { expireSession } = useAuth()
  const areas = useAdminQuery(diagnosisAreasUrl, expireSession)
  const upload = useRef(null)
  const choosePhoto = useRef(null)
  const request = useRef(null)
  const resultsStart = useRef(null)
  const areaSuggestions = useId()
  const analysisHeading = useId()
  const [city, setCity] = useState('')
  const [neighborhood, setNeighborhood] = useState('')
  const [position, setPosition] = useState(null)
  const [mapOpen, setMapOpen] = useState(false)
  const [preview, setPreview] = useState(null)
  const [result, setResult] = useState(null)
  const [offers, setOffers] = useState(null)
  const [error, setError] = useState('')
  const [analysisError, setAnalysisError] = useState('')
  const [busy, setBusy] = useState(false)
  const [visit, setVisit] = useState(null)
  const hasOutput = Boolean(offers || result)
  const useFinalOffers = result && (result.offers.length > 0 || !offers?.offers.length)
  const outOfScope = result?.in_scope === false
  const displayedOffers = outOfScope ? null : useFinalOffers ? result : offers
  const districts = Object.entries(areas.data?.find(item => item.city === city)?.options ?? {})
    .filter(([name]) => name !== city)

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview.url)
  }, [preview])

  useEffect(() => () => request.current?.abort(), [])

  useEffect(() => {
    if (hasOutput) {
      resultsStart.current?.focus({ preventScroll: true })
      resultsStart.current?.scrollIntoView({ block: 'start' })
    }
  }, [hasOutput])

  function changePhoto(event) {
    const photo = event.target.files[0]
    setError('')
    setPreview(null)
    if (!photo) return
    if (!photoTypes.includes(photo.type) || photo.size > 5 * 1024 * 1024 || photo.size === 0) {
      setError('Choose a JPG, PNG, or WebP photo up to 5 MB.')
      event.target.value = ''
      return
    }
    setPreview({ url: URL.createObjectURL(photo), name: photo.name })
  }

  function removePhoto() {
    upload.current.value = ''
    setPreview(null)
    choosePhoto.current.focus()
  }

  function pickPosition(point) {
    const [latitude, longitude] = point
    if (latitude < 29 || latitude > 34 || longitude < 34 || longitude > 40) {
      setError('Pin a visit location in Jordan.')
      return
    }
    setError('')
    setPosition(point)
  }

  async function submit(event) {
    event.preventDefault()
    if (request.current) return
    const fields = new FormData(event.currentTarget)
    setError('')
    if (!fields.get('image')?.size) fields.delete('image')
    if (!fields.get('problem').trim() && !fields.has('image')) {
      setError('Describe the issue or attach a photo.')
      return
    }
    if (position) {
      fields.set('latitude', position[0])
      fields.set('longitude', position[1])
    }
    setResult(null)
    setOffers(null)
    setAnalysisError('')
    setVisit({ area: city, neighborhood, position })
    setBusy(true)
    const controller = new AbortController()
    request.current = controller
    let receivedOffers = false
    try {
      const diagnosis = await runDiagnosis(fields, controller.signal, matches => {
        receivedOffers = true
        setOffers(matches)
      })
      setResult(diagnosis)
    } catch (failure) {
      if (controller.signal.aborted) return
      const response = failure.response
      if ([401, 419].includes(response?.status)) {
        await response.data?.cancel?.().catch(() => {})
        expireSession()
      } else {
        const details = response?.data?.getReader ? await new Response(response.data).json().catch(() => null) : response?.data
        const message = Object.values(details?.errors ?? {}).flat()[0] || details?.message || 'Could not run the diagnosis.'
        if (receivedOffers) setAnalysisError(message)
        else setError(message)
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false)
      request.current = null
    }
  }

  return <>
    <form className={`${diagnosisStyles['diagnosis-card']} ${diagnosisStyles['diagnosis-form']}`} onSubmit={submit} aria-busy={busy}>
      <div className={diagnosisStyles['diagnosis-form-heading']}><span className={diagnosisStyles['diagnosis-icon']}><AdminIcon name="sparkles" /></span>
        <h3>{t('What problem did you notice?')}</h3>
      </div>
      <label>{t('Description')}
        <textarea name="problem" maxLength={1000} rows={3} placeholder={t('Example: The AC runs but does not cool.')} disabled={busy} />
      </label>
      <input ref={upload} name="image" type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={busy} onChange={changePhoto} />
      <div className={diagnosisStyles['diagnosis-upload']}>
        {preview ? <img src={preview.url} alt={t('Attached photo preview')} width="60" height="60" />
          : <span className={diagnosisStyles['diagnosis-icon']}><AdminIcon name="image" /></span>}
        <div>{preview && <p className={diagnosisStyles['diagnosis-photo-name']} dir="auto">{preview.name}</p>}
          <button ref={choosePhoto} type="button" onClick={() => upload.current.click()} disabled={busy}>
            {t(preview ? 'Change photo' : 'Attach a photo')}
          </button>
          {!preview && <small>{t('JPG, PNG, or WebP up to 5 MB')}</small>}
        </div>
        {preview && <button className={diagnosisStyles['diagnosis-remove']} type="button" onClick={removePhoto} disabled={busy}>{t('Remove photo')}</button>}
      </div>
      <div className={diagnosisStyles['diagnosis-fields']}>
        <label>{t('City')}
          <select name="city" value={city} required disabled={busy || !areas.data} onChange={event => {
            setCity(event.target.value)
            setNeighborhood('')
            setPosition(null)
          }}>
            <option value="">{t('Choose a city in Jordan')}</option>
            {areas.data?.map(item => <option key={item.city} value={item.city}>{item.label}</option>)}
          </select>
        </label>
        <label>{t('Neighborhood (optional)')}
          <input name="neighborhood" list={areaSuggestions} value={neighborhood} maxLength={100}
            placeholder={t('Type your neighborhood')} disabled={busy || !city} onChange={event => setNeighborhood(event.target.value)} />
          <datalist id={areaSuggestions}>{districts.map(([arabic, english]) =>
            <option key={arabic} value={language === 'ar' ? arabic : english} />)}</datalist>
        </label>
      </div>
      {city && <details className={diagnosisStyles['diagnosis-map']} onToggle={event => setMapOpen(event.currentTarget.open)}>
        <summary>{t('Pin a visit location (optional)')}{position && <span> · {t('Visit location pinned')}</span>}</summary>
        {mapOpen && <>
          <p>{t('Pin an address to compare approximate distances, or continue using your city and area.')}</p>
          <LocationMap position={position} onPick={busy ? undefined : pickPosition} />
          {position && <button type="button" className={diagnosisStyles['diagnosis-pin-remove']} disabled={busy} onClick={() => setPosition(null)}>{t('Remove pin')}</button>}
        </>}
      </details>}
      {areas.status === 'error' && <div className={diagnosisStyles['diagnosis-location-row']}>
        <p role="alert">{t('Could not load cities.')}</p>
        <button type="button" onClick={areas.retry}>{t('Try again')}</button>
      </div>}
      <button className={`${siteStyles['site-button']} ${diagnosisStyles['diagnosis-submit']}`} data-site-button="" disabled={busy || !areas.data}>
        <AdminIcon name="sparkles" size={19} />{busy ? t('Analyzing.') : t('Analyze issue')}
      </button>
      {error && <p className={diagnosisStyles['diagnosis-error']} role="alert">{t(error)}</p>}
    </form>
    {(busy || hasOutput) && <section className={`${diagnosisStyles['diagnosis-result']} ${homeSectionsStyles['diagnosis-result']}`} aria-label={t('Diagnosis result')} ref={resultsStart} tabIndex={-1}>
      {busy && <div className={`${diagnosisStyles['diagnosis-card']} ${diagnosisStyles['diagnosis-loading']}`} role="status">
        <span className={diagnosisStyles['diagnosis-icon']} aria-hidden="true"><AdminIcon name="sparkles" size={20} /></span>
        <div>
          <strong>{t('Analyzing.')}</strong>
          <p>{t(offers ? 'The AI is still analyzing your issue.' : 'Finding nearby technicians and analyzing the issue.')}</p>
        </div>
        <span className={diagnosisStyles['diagnosis-loading-track']} aria-hidden="true" />
      </div>}
      {displayedOffers?.visit_area && <DiagnosisOffers result={displayedOffers} visit={visit} preliminary={!useFinalOffers || result?.analysis_source === 'catalog'} pending={busy}>
        <div className={diagnosisStyles['diagnosis-progress']}>
          {analysisError && <p className={diagnosisStyles['diagnosis-error']} role="alert">{t(analysisError)}</p>}
          {result && <p role="status"><a className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} href={'#' + analysisHeading}>{t(result.analysis_source === 'catalog' ? 'See preliminary review' : 'See the diagnosis')}</a></p>}
        </div>
      </DiagnosisOffers>}
      {outOfScope ? <div className={diagnosisStyles['diagnosis-card']}>
        <h3>{t('Home maintenance requests only')}</h3>
        <p>{t('Describe a problem at home or attach a photo that shows the issue.')}</p>
      </div> : result && <DiagnosisResults result={result} headingId={analysisHeading} />}
    </section>}
  </>
}
