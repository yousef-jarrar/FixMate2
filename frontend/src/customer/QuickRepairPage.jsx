import { RepairSteps, RepairTypes } from './QuickRepairSteps'
import { notify } from '../shared/interactions'
import RequestClock from './RequestClock'
import { Radar } from './RepairSignal'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { bookingUrls, requestQuickRepair, stopQuickRepair } from '../api/bookings'
import AdminIcon from '../admin/shared/AdminIcon'
import useAdminQuery from '../admin/useAdminQuery'
import useAuth from '../useAuth'
import useRepairArea from './useRepairArea'
import LocationMap from '../shared/LocationMap'
import BookingNotice from '../shared/BookingNotice'
import LocationButton from '../shared/LocationButton'
import useSiteLanguage from '../shared/useSiteLanguage'
import CustomerQueryState from './CustomerQueryState'
import useVisitDraft from './useVisitDraft'
import QuickRepairAddressSearch from './QuickRepairAddressSearch'
import QuickRepairHistory, { QuickRepairAlternatives } from './QuickRepairHistory'
import quickRepairStyles from './quick-repair.module.css'

export default function QuickRepairPage() {
  const [params] = useSearchParams()
  return <QuickRepair key={(params.get('offer') ?? '') + ':' + (params.get('exclude') ?? '')} />
}

function QuickRepair() {
  const { t, language } = useSiteLanguage()
  const { expireSession } = useAuth()
  const [params, setParams] = useSearchParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const targetId = params.get('offer')
  const excludedId = params.get('exclude')
  const { visit, clearVisit } = useVisitDraft(targetId, state?.area || state?.position ? state : null)
  const targetQuery = useAdminQuery(targetId ? bookingUrls.customerOffer(targetId) : null, expireSession)
  const target = targetQuery.data?.data
  const options = useAdminQuery(bookingUrls.quickRepair + '/options', expireSession)
  const history = useAdminQuery(bookingUrls.quickRepair + '?page=' + encodeURIComponent(params.get('page') ?? '1'), expireSession)
  const refreshHistory = history.retry
  const form = useRef(null)
  const results = useRef(null)
  const mapHeading = useRef(null)
  const [position, setPosition] = useState(visit?.position ?? null)
  const [area, setArea] = useState(visit?.area ?? '')
  const [addressLabel, setAddressLabel] = useState('')
  const areaView = useRepairArea(area)
  const ar = language === 'ar'
  const [serviceId, setServiceId] = useState(params.get('service') ?? '')
  const [filter, setFilter] = useState(null)
  const services = options.data?.services ?? []
  const category = filter ?? services.find(s => String(s.id) === serviceId)?.category ?? ''
  const [budget, setBudget] = useState(state?.maxPrice ?? '')
  const fee = Number(options.data?.rapid_fee ?? 0)
  const total = target ? Number(target.price) + fee : Number(budget)
  const [offers, setOffers] = useState(null)
  const [quotedFee, setQuotedFee] = useState(null)
  const [busy, setBusy] = useState(false)
  const stopPending = useRef(false)
  const [stopping, setStopping] = useState(false)
  const [stoppedId, setStoppedId] = useState(null)
  const [stopError, setStopError] = useState('')
  const [receipt, setReceipt] = useState(null)
  const [error, setError] = useState('')
  const locale = language === 'ar' ? 'ar-JO' : 'en-JO'
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'JOD', minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const clock = new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Amman', dateStyle: 'medium', timeStyle: 'short' })
  const distance = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, style: 'unit', unit: 'kilometer' })
  const currentRequest = receipt && receipt.snapshot === history.latestData ? receipt : history.latestData?.active_request
  const activeRequest = currentRequest?.id === stoppedId ? null : currentRequest
  const activeRequestId = activeRequest?.id
  const hasUnpaid = history.latestData?.data.some(item => item.booking?.awaiting_deposit)
  const lastActive = useRef(null)
  const items = history.latestData?.data
  useEffect(() => {
    if (activeRequestId) lastActive.current = activeRequestId
    else if (lastActive.current && items) {
      const item = items.find(row => row.id === lastActive.current)
      if (item?.booking_id) notify(ar ? 'قبل الفني طلبك. تابع الحجز من سجل الطلبات.' : 'Technician accepted. Check your booking in request history.')
      if (item) lastActive.current = null
    }
  }, [activeRequestId, items, ar])
  const canSend = !busy && !stopping && !activeRequest
  const accepted = !busy && !activeRequest && receipt && items?.find(row => row.id === receipt.id && row.booking_id)
  const responseMinutes = options.data?.response_minutes

  useEffect(() => {
    if (!activeRequestId && !hasUnpaid) return
    const timer = window.setInterval(refreshHistory, 12000)
    return () => window.clearInterval(timer)
  }, [activeRequestId, hasUnpaid, refreshHistory])

  useEffect(() => {
    if (!offers) return
    results.current?.focus({ preventScroll: true })
    results.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [offers])

  function changeArea(event) {
    setArea(event.target.value)
    setPosition(null)
    setAddressLabel('')
  }

  function resetResults() {
    setOffers(null)
    setError('')
  }

  const pick = useCallback((point, label = '') => {
    const [latitude, longitude] = point
    if (latitude < 29 || latitude > 34 || longitude < 34 || longitude > 40) {
      setError('Pin a visit location in Jordan.')
      return
    }
    resetResults()
    setPosition(point)
    setAddressLabel(label)
  }, [])

  async function stopSearch(id) {
    setStopping(true)
    setStopError('')
    if (!id) {
      // Wait for the POST to return its ID so the server also closes the request.
      stopPending.current = true
      return
    }
    try {
      await stopQuickRepair(id)
      setStoppedId(id)
      setReceipt(null)
      setOffers(null)
    } catch (failure) {
      const status = failure.response?.status
      if ([401, 419].includes(status)) expireSession()
      else setStopError(status === 409 ? 'This request has already closed. Check its status below.' : 'Could not confirm the stop. Check the request status.')
    } finally {
      setStopping(false)
      refreshHistory()
    }
  }

  async function sendRequest(event) {
    event.preventDefault()
    if (!canSend || !form.current?.reportValidity() || !options.data) return
    if (!position) {
      mapHeading.current?.focus()
      setError('Pin the visit location before sending your request.')
      return
    }

    const fields = Object.fromEntries(new FormData(form.current))
    setError('')
    setOffers(null)
    setReceipt(null)
    setStopError('')
    setStoppedId(null)
    setBusy(true)
    try {
      const data = await requestQuickRepair({
        ...fields, latitude: position[0], longitude: position[1],
        quoted_rapid_fee: options.data.rapid_fee,
        ...(targetId ? { target_offer_id: targetId } : excludedId ? { excluded_offer_id: excludedId } : {}),
      })
      clearVisit()
      setReceipt({ id: data.id, technician_count: data.technician_count, expires_at: data.expires_at, snapshot: history.latestData })
      if (stopPending.current) {
        await stopSearch(data.id)
        return
      }
      setQuotedFee(data.rapid_fee)
      setOffers(data.data)
      if (params.has('page')) setParams(previous => { previous.delete('page'); return previous })
      else history.retry()
    } catch (failure) {
      const response = failure.response
      if ([401, 419].includes(response?.status)) expireSession()
      else {
        if (response?.status === 409) {
          history.retry()
          if (response.data?.message === 'The quick repair fee changed. Search again to see the new total.') options.retry()
        }
        if (response?.data?.code === 'target_unavailable') {
          const search = new URLSearchParams({ exclude: targetId, service: fields.service_id })
          navigate('/nearby?' + search, {
            replace: true,
            state: { area: fields.area, position, maxPrice: fields.max_price, previousTechnician: target?.technician },
          })
          return
        }
        setError(Object.values(response?.data?.errors ?? {}).flat()[0] || response?.data?.message || 'Could not complete the request.')
      }
    } finally {
      stopPending.current = false
      setStopping(false)
      setBusy(false)
    }
  }

  const stopButton = <button type="button" className={quickRepairStyles.stopSearch} disabled={stopping}
    onClick={() => stopSearch(busy ? null : activeRequestId)}>
    <span aria-hidden="true" />{t(stopping ? 'Stopping…' : 'Stop search')}
  </button>
  const requestBlock = (busy || activeRequest) && <div className={quickRepairStyles['quick-send-note']} role="status">
    <Radar />
    {!busy && activeRequest && <RequestClock key={activeRequest.id} deadline={activeRequest.expires_at} minutes={responseMinutes} refresh={refreshHistory} />}
    <span>{busy ? t(targetId ? 'Checking availability…' : 'Searching and sending request…') : <>
      {t('Waiting for a technician')} <bdi>#{activeRequest.id}</bdi>
      {' '}<a className={siteStyles['site-text-link']} href="#quick-history">{t('View request status')}</a>
    </>}</span>
    {!busy && activeRequest?.technician_count != null && <strong>{ar ? 'عدد الفنيين المطابقين' : 'Matching technicians'} · {activeRequest.technician_count}</strong>}
    {stopButton}
  </div>
  const locationError = error === 'Pin the visit location before sending your request.'
  const requestError = error && !locationError && <p className={quickRepairStyles['quick-alert']} role="alert">{t(error)}</p>

  return <div className={quickRepairStyles['quick-repair']}>
    <header className={quickRepairStyles['quick-hero']}>
      <div className={quickRepairStyles.intro}>
        <span><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M14 1 3 14h8L9 23l12-14h-8Z" /></svg>{t('Quick repair')}</span>
        <h1>{ar ? 'عطل مستعجل؟ ' : 'Need a repair? '}<em>{ar ? 'تِكرَم خلال ساعة' : 'Tekram within the hour'}</em></h1>
        <p>{t(targetId ? 'Confirm the visit location and send your request to the selected technician.' : 'Find technicians who cover your area and have a visit available within the next hour.')}</p>
        <a href="#quick-history"><AdminIcon name="bookings" size={16} />{t('Quick repair requests')}</a>
      </div>
    </header>
    {excludedId && state?.previousTechnician && <BookingNotice title={t('Find another technician')}>
      <p role="status">{t('{technician} is busy with another booking. No request was sent.').replace('{technician}', state.previousTechnician)}</p>
    </BookingNotice>}
    {target && <section className={quickRepairStyles['quick-selected']} aria-labelledby="quick-selected-heading">
      <span className={quickRepairStyles['quick-selected-icon']}><AdminIcon name="users" size={22} /></span>
      <div>
        <h2 id="quick-selected-heading">{t('Selected technician')}</h2>
        <Link className={quickRepairStyles['quick-selected-name']} to={target.technician_url} dir="auto">{target.technician}</Link>
        <p dir="auto">{target.name}</p>
      </div>
      {options.data && <div className={quickRepairStyles['quick-selected-total']}>
        <span>{t('Total including quick repair fee')}</span>
        <strong><bdi>{money.format(Number(target.price) + Number(options.data.rapid_fee))}</bdi></strong>
      </div>}
      {!options.data && <CustomerQueryState query={options} loading="Loading service areas." error="Could not load service areas." />}
    </section>}
    {targetId && !target && <CustomerQueryState query={targetQuery} loading="Loading the offer." error="Could not load this service offer." />}
    <div className={quickRepairStyles['quick-main']}>
      <section className={quickRepairStyles['quick-card']}>
        <h2 className={quickRepairStyles['quick-step']}><span aria-hidden="true">1</span>{t('Choose the service and budget')}</h2>
        {!target && <CustomerQueryState query={options} loading="Loading service areas." error="Could not load service areas." />}
        {options.data && (!targetId || target) && <form id="quick-form" ref={form} className={quickRepairStyles['quick-form']} onSubmit={sendRequest} onChange={resetResults} aria-busy={Boolean(busy)}>
          {target && <input type="hidden" name="service_id" value={target.service_id} />}
          {!target && <RepairTypes services={services} category={category} disabled={busy} choose={name => {
            setFilter(name)
            const matching = services.filter(s => s.category === name)
            setServiceId(matching.length === 1 ? String(matching[0].id) : '')
            resetResults()
          }} />}
          <label>{t('Service')}<select name={target ? undefined : 'service_id'} required value={target?.service_id ?? serviceId} onChange={event => setServiceId(event.target.value)} disabled={Boolean(busy || target)}>

            <option value="" disabled>{t('Choose a service')}</option>
            {target && !options.data.services.some(service => service.id === target.service_id) && <option value={target.service_id}>{target.name}</option>}
            {services.filter(s => target || !category || s.category === category).map(service => <option key={service.id} value={service.id}>{service.name}</option>)}
          </select></label>
          <div className={quickRepairStyles['quick-fields']}>
            <label>{t('Area')}<select name="area" required value={area} onChange={changeArea} disabled={Boolean(busy)}>
              <option value="" disabled>{t('Choose your area')}</option>
              {Object.entries(options.data.areas).map(([value, label]) => <option key={value} value={value}>{language === 'ar' ? value : label}</option>)}
            </select></label>
            <label>{target ? t('Total including quick repair fee') : t('Maximum budget (JOD)')}
              <input name="max_price" type="number" min=".01" max="99999" step=".01" placeholder="50" value={target ? total.toFixed(2) : budget} readOnly={Boolean(target)} onChange={event => setBudget(event.target.value)} aria-describedby="quick-budget-help" required disabled={Boolean(busy)} />
            </label>
          </div>
          <small className={quickRepairStyles['quick-budget-help']} id="quick-budget-help">{t('Includes the quick repair fee.')}</small>
          <BookingNotice title={t('What happens after you send?')}>
            <p>{t(target ? 'Only the selected technician receives this request. Pay the deposit after acceptance.' : 'Searching sends your request to the closest matching technicians. The first to accept gets the booking. Pay the deposit after acceptance.')}</p>
            {responseMinutes && <p>{t('If nobody accepts within {minutes} minutes, the request expires.').replace('{minutes}', new Intl.NumberFormat(locale).format(responseMinutes))}</p>}
          </BookingNotice>
        </form>}
      </section>
      <section className={`${quickRepairStyles['quick-card']} ${quickRepairStyles['quick-map-card']}`}>
        <h2 className={quickRepairStyles['quick-step']} ref={mapHeading} tabIndex={-1}><span aria-hidden="true">2</span>{t('Pin the visit location')}</h2>
        <p>{t('Tap the map to place your pin. Technician pins show approximate work locations.')}</p>
        {locationError && <p className={quickRepairStyles['quick-alert']} role="alert">{t(error)}</p>}
        <QuickRepairAddressSearch key={area} area={area} busy={busy} onPick={pick} />
        {area && !position && areaView && !areaView.center && <p role="status">{t('Could not find the area on the map. Search for a street or place the pin manually.')}</p>}
        {area && !position && areaView && areaView.center?.approximate && <p role="status">{t('Showing the surrounding area. Search for your street or place the pin on the map.')}</p>}
        <LocationMap position={position} offers={activeRequestId && activeRequestId === receipt?.id ? offers : null} onPick={busy ? undefined : pick} areaCenter={areaView?.center} pinLabel={addressLabel} />
        <div className={quickRepairStyles['quick-map-actions']}>
          <LocationButton onLocate={pick} disabled={Boolean(busy)} />
          <span data-pinned={Boolean(position)}><AdminIcon name={position ? 'check' : 'pin'} size={17} />{t(position ? 'Visit location pinned' : 'Pin a location to start searching')}</span>
        </div>
      </section>
      <div className={quickRepairStyles.checkoutRow}>
        {options.data && (!targetId || target) && <div className={quickRepairStyles.summary} aria-live="polite">
          <span>{target ? t('Service price') : ar ? 'الحد الأعلى لسعر الخدمة' : 'Service price limit'}<bdi>{total >= fee && total > 0 ? money.format(total - fee) : '—'}</bdi></span>
          <span>{t('Quick repair fee')}<bdi>{money.format(fee)}</bdi></span>
          <strong>{target ? t('Total including quick repair fee') : ar ? 'سقف الميزانية شامل الرسوم' : 'Budget including fee'}<bdi>{total > 0 ? money.format(total) : '—'}</bdi></strong>
        </div>}
        {!activeRequest && !busy && (!targetId || target) && <div className={quickRepairStyles.submitBar}>
          <button className={siteStyles['site-button']} data-site-button="" type="submit" form="quick-form" disabled={!canSend || !options.data}>
            <AdminIcon name="tool" size={18} />{t(targetId ? 'Send quick repair request to this technician' : 'Search and send request')}
          </button>
        </div>}
        {requestError}
      </div>
    </div>
    {targetId && targetQuery.status === 'error' && <section className={quickRepairStyles['quick-card']} aria-live="polite">
      <p>{t('Could not load this service offer.')}</p>
      <QuickRepairAlternatives offerId={targetId} serviceId={target?.service_id} visit={state} />
    </section>}
    {(busy || activeRequest || stoppedId || stopError || accepted) && <section className={quickRepairStyles['quick-card']} aria-live="polite">
      <h2 className={quickRepairStyles['quick-step']} ref={results} tabIndex={-1}><span aria-hidden="true">3</span>{t('Track your quick repair request')}</h2>
      {stoppedId && !activeRequest && !busy && !error && <p role="status">{t('Search stopped')} <bdi>#{stoppedId}</bdi></p>}
      {stopError && <p role="alert" className={quickRepairStyles['quick-alert']}>{t(stopError)}</p>}
      {requestBlock}
      {activeRequest && <RepairSteps />}
      {accepted && <div data-accepted="true">
        <RepairSteps booking={accepted.booking} />
        <Link className={siteStyles['site-button']} to={'/profile/bookings?booking=' + accepted.booking_id}>{t('View booking')} #{accepted.booking_id}</Link>
      </div>}
      {offers && activeRequestId === receipt?.id && <div className={quickRepairStyles['quick-offers']}>{offers.map(offer => <article key={offer.id}>
          {offer.image_url ? <img className={quickRepairStyles['quick-match-icon']} src={offer.image_url} alt="" />
            : <span className={quickRepairStyles['quick-match-icon']}><AdminIcon name="tool" /></span>}
          <div><Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to={offer.technician_url}><bdi>{offer.technician}</bdi></Link>
            <p dir="auto">{offer.name}</p>
            {offer.next_visit ? <p>{t('Earliest visit')} <bdi>{clock.format(new Date(offer.next_visit))}</bdi></p>
              : <p>{t('Visit time is confirmed after the technician accepts.')}</p>}
          </div>
          <div><strong><bdi>{money.format(offer.total_price)}</bdi></strong>
            {Number(quotedFee) > 0 && <p>{t('Service price')} <bdi>{money.format(offer.price)}</bdi><br />
              {t('Quick repair fee')} <bdi>{money.format(quotedFee)}</bdi></p>}
            {offer.distance_km != null && <p><bdi>{distance.format(offer.distance_km)}</bdi></p>}
          </div>
        </article>)}</div>}
    </section>}
    <QuickRepairHistory history={history} onPageChange={page => setParams(previous => { previous.set('page', page); return previous })} money={money} clock={clock} />
  </div>
}
