import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import AdminIcon from '../admin/shared/AdminIcon'
import useAdminQuery from '../admin/useAdminQuery'
import useAuth from '../useAuth'
import LocationMap from '../shared/LocationMap'
import BookingNotice from '../shared/BookingNotice'
import LocationButton from '../shared/LocationButton'
import RecordPagination from '../shared/RecordPagination'
import useSiteLanguage from '../shared/useSiteLanguage'
import CustomerQueryState from './CustomerQueryState'
import CustomerBookingActions from './CustomerBookingActions'
import '../shared/booking-actions.css'
import './quick-repair.css'

const endpoint = '/api/customer/dispatch'

export default function QuickRepairPage() {
  const { t, language } = useSiteLanguage()
  const { expireSession } = useAuth()
  const [params, setParams] = useSearchParams()
  const options = useAdminQuery(endpoint + '/options', expireSession)
  const history = useAdminQuery(endpoint + '?page=' + encodeURIComponent(params.get('page') ?? '1'), expireSession)
  const refreshHistory = history.retry
  const form = useRef(null)
  const results = useRef(null)
  const historyHeading = useRef(null)
  const [position, setPosition] = useState(null)
  const [offers, setOffers] = useState(null)
  const [quotedFee, setQuotedFee] = useState(null)
  const [busy, setBusy] = useState('')
  const [receipt, setReceipt] = useState(null)
  const [error, setError] = useState('')
  const locale = language === 'ar' ? 'ar-JO' : 'en-JO'
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'JOD', minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const clock = new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Amman', dateStyle: 'medium', timeStyle: 'short' })
  const distance = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, style: 'unit', unit: 'kilometer' })
  const activeRequest = receipt && receipt.snapshot === history.latestData ? receipt : history.latestData?.active_request
  const activeRequestId = activeRequest?.id
  const hasUnpaid = history.latestData?.data.some(item => item.booking?.awaiting_deposit)
  const responseMinutes = options.data?.response_minutes

  useEffect(() => {
    if (!activeRequestId && !hasUnpaid) return
    const timer = window.setInterval(refreshHistory, 12000)
    return () => window.clearInterval(timer)
  }, [activeRequestId, hasUnpaid, refreshHistory])

  useEffect(() => {
    if (offers) results.current?.focus()
  }, [offers])

  useEffect(() => {
    if (receipt) historyHeading.current?.focus()
  }, [receipt])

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

  async function submit(action) {
    if (busy || !form.current?.reportValidity() || !position) return
    if (action === 'send' && (!offers?.length || activeRequest || !history.latestData)) return
    const fields = Object.fromEntries(new FormData(form.current))
    setError('')
    setBusy(action)
    if (action === 'search') setOffers(null)
    try {
      await api.get('/sanctum/csrf-cookie')
      const { data } = await api.post(endpoint + (action === 'send' ? '' : '/nearby'), {
        ...fields, latitude: position[0], longitude: position[1],
        ...(action === 'send' ? { quoted_rapid_fee: quotedFee } : {}),
      })
      if (action === 'send') {
        setReceipt({ ...data, snapshot: history.latestData })
        setOffers(null)
        if (params.has('page')) setParams({})
        else history.retry()
      } else {
        setQuotedFee(data.rapid_fee)
        setOffers(data.data)
      }
    } catch (failure) {
      const response = failure.response
      if ([401, 419].includes(response?.status)) expireSession()
      else {
        if (response?.status === 409 && action === 'send') {
          history.retry()
          options.retry()
          if (response.data?.message !== 'You already have an active quick repair request.') setOffers(null)
        }
        setError(Object.values(response?.data?.errors ?? {}).flat()[0] || response?.data?.message || 'Could not complete the request.')
      }
    } finally {
      setBusy('')
    }
  }

  return <div className="quick-repair">
    <header className="quick-hero">
      <div className="quick-hero-icon"><AdminIcon name="tool" size={28} /></div>
      <div><h1>{t('Quick repair')}</h1><p>{t('Find technicians who cover your area and have a visit available within the next three hours.')}</p></div>
      <a href="#quick-history">{t('Quick repair requests')}</a>
    </header>
    <div className="quick-main">
      <section className="quick-card">
        <h2 className="quick-step"><span aria-hidden="true">1</span>{t('Choose the service and budget')}</h2>
        <CustomerQueryState query={options} loading="Loading service areas." error="Could not load service areas." />
        {options.data && <form id="quick-form" ref={form} className="quick-form" onSubmit={event => { event.preventDefault(); submit('search') }} onChange={resetResults} aria-busy={Boolean(busy)}>
          <label>{t('Service')}<select name="service_id" required defaultValue="" disabled={Boolean(busy)}>
            <option value="" disabled>{t('Choose a service')}</option>
            {options.data.services.map(service => <option key={service.id} value={service.id}>{service.name}</option>)}
          </select></label>
          <div className="quick-fields">
            <label>{t('Area')}<select name="area" required defaultValue="" disabled={Boolean(busy)}>
              <option value="" disabled>{t('Choose your area')}</option>
              {Object.entries(options.data.areas).map(([value, label]) => <option key={value} value={value}>{language === 'ar' ? value : label}</option>)}
            </select></label>
            <label>{t('Maximum budget (JOD)')}
              <input name="max_price" type="number" min=".01" max="99999" step=".01" placeholder="50" aria-describedby="quick-budget-help" required disabled={Boolean(busy)} />
            </label>
          </div>
          <small className="quick-budget-help" id="quick-budget-help">{t('Includes the quick repair fee.')}</small>
          {Number(offers ? quotedFee : options.data.rapid_fee) > 0 && <div className="quick-fee">
            <span>{t('Quick repair fee')}</span><strong><bdi>{money.format(offers ? quotedFee : options.data.rapid_fee)}</bdi></strong>
          </div>}
          <BookingNotice title={t('What happens after you send?')}>
            <p>{t('The first matching technician to accept gets the booking. Pay the deposit after acceptance.')}</p>
            {responseMinutes && <p>{t('If nobody accepts within {minutes} minutes, the request expires.').replace('{minutes}', new Intl.NumberFormat(locale).format(responseMinutes))}</p>}
          </BookingNotice>
        </form>}
      </section>
      <section className="quick-card quick-map-card">
        <h2 className="quick-step"><span aria-hidden="true">2</span>{t('Pin the visit location')}</h2>
        <p>{t('Tap the map to place your pin. Technician pins show approximate work locations.')}</p>
        <LocationMap position={position} offers={offers} onPick={busy ? undefined : pick} />
        <div className="quick-map-actions">
          <LocationButton onLocate={pick} disabled={Boolean(busy)} />
          <span data-pinned={Boolean(position)}><AdminIcon name={position ? 'check' : 'pin'} size={17} />{t(position ? 'Visit location pinned' : 'Pin a location to start searching')}</span>
        </div>
        <button className="site-button quick-search" type="submit" form="quick-form" disabled={Boolean(busy) || !position || !options.data}><AdminIcon name="pin" size={17} />{t(busy === 'search' ? 'Searching for available technicians.' : 'Find nearest')}</button>
      </section>
    </div>
    {error && <p className="quick-alert" role="alert">{t(error)}</p>}
    <section className="quick-card quick-results" aria-live="polite">
      <h2 className="quick-step" ref={results} tabIndex={-1}><span aria-hidden="true">3</span>{t('Review matches and send the request')}</h2>
      {!offers && <p>{t('Available technicians will appear here after you search.')}</p>}
      {offers && <>
      {offers.length === 0 ? <p>{t('No matching technicians can visit within three hours. Try another service, area, or budget, or book a scheduled visit.')} <Link className="site-text-link" to="/services">{t('Browse services')}</Link></p>
        : <div className="quick-offers">{offers.map(offer => <article key={offer.id}>
          {offer.image_url ? <img className="quick-match-icon" src={offer.image_url} alt="" />
            : <span className="quick-match-icon"><AdminIcon name="tool" /></span>}
          <div><Link className="site-text-link" to={offer.technician_url}><bdi>{offer.technician}</bdi></Link>
            <p dir="auto">{offer.name}</p>
            <p>{t('Earliest visit')} <bdi>{clock.format(new Date(offer.next_visit))}</bdi></p>
          </div>
          <div><strong><bdi>{money.format(offer.total_price)}</bdi></strong>
            {Number(quotedFee) > 0 && <p>{t('Service price')} <bdi>{money.format(offer.price)}</bdi><br />
              {t('Quick repair fee')} <bdi>{money.format(quotedFee)}</bdi></p>}
            {offer.distance_km != null && <p><bdi>{distance.format(offer.distance_km)}</bdi></p>}
          </div>
        </article>)}</div>}
        {offers.length > 0 && <div className="quick-send">
          <button className="site-button" type="button" onClick={() => submit('send')} disabled={Boolean(busy) || Boolean(activeRequest) || !history.latestData}>
            {t(busy === 'send' ? 'Sending.' : 'Send quick request')}
          </button>
          {activeRequest && <a className="site-text-link" href="#quick-history">{t('You already have an active quick repair request.')}</a>}
        </div>}
      </>}
    </section>
    <section className="quick-card quick-history" id="quick-history">
      <div className="site-section-heading"><h2 ref={historyHeading} tabIndex={-1}>{t('Quick repair requests')}</h2><button className="quick-secondary" type="button" onClick={refreshHistory}><AdminIcon name="retry" size={17} />{t('Refresh')}</button></div>
      {receipt && <p className="quick-success" role="status">{t('Request sent. Follow its status under Quick repair requests.')} <bdi>#{receipt.id}</bdi></p>}
      {(history.status !== 'loading' || !history.latestData) && <CustomerQueryState query={history} loading="Loading requests." error="Could not load your requests." />}
      {history.latestData && <>
        {history.latestData.data.length === 0 && <p>{t('No quick requests yet.')}</p>}
        <ul>{history.latestData.data.map(item => <li key={item.id}>
          <div><strong dir="auto">{item.service.name}</strong><p><bdi>#{item.id}</bdi> · <bdi>{item.area}</bdi></p>
            {Number(item.rapid_fee) > 0 && <p>{t('Quick repair fee')} <bdi>{money.format(item.rapid_fee)}</bdi></p>}
          </div>
          {item.booking_id ? <div>
            {item.booking && <CustomerBookingActions booking={item.booking} onChanged={refreshHistory} fromNotification />}
            <Link className="site-text-link" to={'/profile/bookings?booking=' + item.booking_id}>{t('View booking')} <bdi>#{item.booking_id}</bdi></Link>
          </div>
            : <span className="quick-status" data-expired={item.expired}>{t(item.expired ? 'Expired' : 'Waiting for a technician')}{!item.expired && <> · <bdi>{clock.format(new Date(item.expires_at))}</bdi></>}</span>}
        </li>)}</ul>
        <RecordPagination pagination={history.latestData} label="Quick repair pages" onPageChange={page => setParams({ page })} />
      </>}
    </section>
  </div>
}
