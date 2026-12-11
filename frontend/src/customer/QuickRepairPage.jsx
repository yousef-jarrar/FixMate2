import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { bookingUrls, requestQuickRepair } from '../api/bookings'
import AdminIcon from '../admin/shared/AdminIcon'
import useAdminQuery from '../admin/useAdminQuery'
import useAuth from '../useAuth'
import LocationMap from '../shared/LocationMap'
import BookingNotice from '../shared/BookingNotice'
import LocationButton from '../shared/LocationButton'
import useSiteLanguage from '../shared/useSiteLanguage'
import CustomerQueryState from './CustomerQueryState'
import QuickRepairHistory from './QuickRepairHistory'
import quickRepairStyles from './quick-repair.module.css'

export default function QuickRepairPage() {
  const { t, language } = useSiteLanguage()
  const { expireSession } = useAuth()
  const [params, setParams] = useSearchParams()
  const options = useAdminQuery(bookingUrls.quickRepair + '/options', expireSession)
  const history = useAdminQuery(bookingUrls.quickRepair + '?page=' + encodeURIComponent(params.get('page') ?? '1'), expireSession)
  const refreshHistory = history.retry
  const form = useRef(null)
  const results = useRef(null)
  const [position, setPosition] = useState(null)
  const [offers, setOffers] = useState(null)
  const [quotedFee, setQuotedFee] = useState(null)
  const [busy, setBusy] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [error, setError] = useState('')
  const locale = language === 'ar' ? 'ar-JO' : 'en-JO'
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'JOD', minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const clock = new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Amman', dateStyle: 'medium', timeStyle: 'short' })
  const distance = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, style: 'unit', unit: 'kilometer' })
  const activeRequest = receipt && receipt.snapshot === history.latestData ? receipt : history.latestData?.active_request
  const activeRequestId = activeRequest?.id
  const hasUnpaid = history.latestData?.data.some(item => item.booking?.awaiting_deposit)
  const canSend = !busy && !activeRequest && Boolean(history.latestData)
  const responseMinutes = options.data?.response_minutes

  useEffect(() => {
    if (!activeRequestId && !hasUnpaid) return
    const timer = window.setInterval(refreshHistory, 12000)
    return () => window.clearInterval(timer)
  }, [activeRequestId, hasUnpaid, refreshHistory])

  useEffect(() => {
    if (offers) results.current?.focus()
  }, [offers])

  function resetResults() {
    setOffers(null)
    setError('')
  }

  const pick = useCallback(point => {
    const [latitude, longitude] = point
    if (latitude < 29 || latitude > 34 || longitude < 34 || longitude > 40) {
      setError('Pin a visit location in Jordan.')
      return
    }
    resetResults()
    setPosition(point)
  }, [])

  async function sendRequest(event) {
    event.preventDefault()
    if (!canSend || !form.current?.reportValidity() || !position || !options.data) return

    const fields = Object.fromEntries(new FormData(form.current))
    setError('')
    setOffers(null)
    setReceipt(null)
    setBusy(true)
    try {
      const data = await requestQuickRepair({
        ...fields, latitude: position[0], longitude: position[1],
        quoted_rapid_fee: options.data.rapid_fee,
      })
      setReceipt({ id: data.id, expires_at: data.expires_at, snapshot: history.latestData })
      setQuotedFee(data.rapid_fee)
      setOffers(data.data)
      if (params.has('page')) setParams({})
      else history.retry()
    } catch (failure) {
      const response = failure.response
      if ([401, 419].includes(response?.status)) expireSession()
      else {
        if (response?.status === 409) {
          history.retry()
          if (response.data?.message === 'The quick repair fee changed. Search again to see the new total.') options.retry()
        }
        setError(Object.values(response?.data?.errors ?? {}).flat()[0] || response?.data?.message || 'Could not complete the request.')
      }
    } finally {
      setBusy(false)
    }
  }

  return <div className={quickRepairStyles['quick-repair']}>
    <header className={quickRepairStyles['quick-hero']}>
      <div className={quickRepairStyles['quick-hero-icon']}><AdminIcon name="tool" size={28} /></div>
      <div><h1>{t('Quick repair')}</h1><p>{t('Find technicians who cover your area and have a visit available within the next hour.')}</p></div>
      <a href="#quick-history">{t('Quick repair requests')}</a>
    </header>
    <div className={quickRepairStyles['quick-main']}>
      <section className={quickRepairStyles['quick-card']}>
        <h2 className={quickRepairStyles['quick-step']}><span aria-hidden="true">1</span>{t('Choose the service and budget')}</h2>
        <CustomerQueryState query={options} loading="Loading service areas." error="Could not load service areas." />
        {options.data && <form id="quick-form" ref={form} className={quickRepairStyles['quick-form']} onSubmit={sendRequest} onChange={resetResults} aria-busy={Boolean(busy)}>
          <label>{t('Service')}<select name="service_id" required defaultValue="" disabled={Boolean(busy)}>
            <option value="" disabled>{t('Choose a service')}</option>
            {options.data.services.map(service => <option key={service.id} value={service.id}>{service.name}</option>)}
          </select></label>
          <div className={quickRepairStyles['quick-fields']}>
            <label>{t('Area')}<select name="area" required defaultValue="" disabled={Boolean(busy)}>
              <option value="" disabled>{t('Choose your area')}</option>
              {Object.entries(options.data.areas).map(([value, label]) => <option key={value} value={value}>{language === 'ar' ? value : label}</option>)}
            </select></label>
            <label>{t('Maximum budget (JOD)')}
              <input name="max_price" type="number" min=".01" max="99999" step=".01" placeholder="50" aria-describedby="quick-budget-help" required disabled={Boolean(busy)} />
            </label>
          </div>
          <small className={quickRepairStyles['quick-budget-help']} id="quick-budget-help">{t('Includes the quick repair fee.')}</small>
          {Number(offers ? quotedFee : options.data.rapid_fee) > 0 && <div className={quickRepairStyles['quick-fee']}>
            <span>{t('Quick repair fee')}</span><strong><bdi>{money.format(offers ? quotedFee : options.data.rapid_fee)}</bdi></strong>
          </div>}
          <BookingNotice title={t('What happens after you send?')}>
            <p>{t('Searching sends your request to the closest matching technicians. The first to accept gets the booking. Pay the deposit after acceptance.')}</p>
            {responseMinutes && <p>{t('If nobody accepts within {minutes} minutes, the request expires.').replace('{minutes}', new Intl.NumberFormat(locale).format(responseMinutes))}</p>}
          </BookingNotice>
        </form>}
      </section>
      <section className={`${quickRepairStyles['quick-card']} ${quickRepairStyles['quick-map-card']}`}>
        <h2 className={quickRepairStyles['quick-step']}><span aria-hidden="true">2</span>{t('Pin the visit location')}</h2>
        <p>{t('Tap the map to place your pin. Technician pins show approximate work locations.')}</p>
        <LocationMap position={position} offers={offers} onPick={busy ? undefined : pick} />
        <div className={quickRepairStyles['quick-map-actions']}>
          <LocationButton onLocate={pick} disabled={Boolean(busy)} />
          <span data-pinned={Boolean(position)}><AdminIcon name={position ? 'check' : 'pin'} size={17} />{t(position ? 'Visit location pinned' : 'Pin a location to start searching')}</span>
        </div>
        <button className={`${siteStyles['site-button']} ${quickRepairStyles['quick-search']}`} data-site-button="" type="submit" form="quick-form" disabled={!canSend || !position || !options.data}><AdminIcon name="pin" size={17} />{t(busy ? 'Searching and sending request…' : 'Search and send request')}</button>
      </section>
    </div>
    {error && <p className={quickRepairStyles['quick-alert']} role="alert">{t(error)}</p>}
    <section className={`${quickRepairStyles['quick-card']} quick-results`} aria-live="polite">
      <h2 className={quickRepairStyles['quick-step']} ref={results} tabIndex={-1}><span aria-hidden="true">3</span>{t('Track your quick repair request')}</h2>
      {receipt && <p className={quickRepairStyles['quick-success']} role="status">{t('Request sent. Follow its status under Quick repair requests.')} <bdi>#{receipt.id}</bdi></p>}
      {activeRequest && !receipt && <a className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']} ${quickRepairStyles['quick-active-request']}`} href="#quick-history">{t('You already have an active quick repair request.')}</a>}
      {!offers && !activeRequest && <p>{t('Technicians who receive the request will appear here, closest first.')}</p>}
      {offers && <div className={quickRepairStyles['quick-offers']}>{offers.map(offer => <article key={offer.id}>
          {offer.image_url ? <img className={quickRepairStyles['quick-match-icon']} src={offer.image_url} alt="" />
            : <span className={quickRepairStyles['quick-match-icon']}><AdminIcon name="tool" /></span>}
          <div><Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to={offer.technician_url}><bdi>{offer.technician}</bdi></Link>
            <p dir="auto">{offer.name}</p>
            <p>{t('Earliest visit')} <bdi>{clock.format(new Date(offer.next_visit))}</bdi></p>
          </div>
          <div><strong><bdi>{money.format(offer.total_price)}</bdi></strong>
            {Number(quotedFee) > 0 && <p>{t('Service price')} <bdi>{money.format(offer.price)}</bdi><br />
              {t('Quick repair fee')} <bdi>{money.format(quotedFee)}</bdi></p>}
            {offer.distance_km != null && <p><bdi>{distance.format(offer.distance_km)}</bdi></p>}
          </div>
        </article>)}</div>}
    </section>
    <QuickRepairHistory history={history} onPageChange={page => setParams({ page })} money={money} clock={clock} />
  </div>
}
