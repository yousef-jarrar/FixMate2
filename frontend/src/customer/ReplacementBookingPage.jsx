import BookingNotice from '../shared/BookingNotice'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import useAdminQuery from '../admin/useAdminQuery'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import CustomerQueryState from './CustomerQueryState'
import './replacement-booking.css'

export default function ReplacementBookingPage() {
  const { bookingId } = useParams()
  const { t, language } = useSiteLanguage()
  const { expireSession } = useAuth()
  const navigate = useNavigate()
  const endpoint = '/api/customer/bookings/' + encodeURIComponent(bookingId) + '/replacement'
  const query = useAdminQuery(endpoint, expireSession)
  const preview = query.data?.data
  const [selected, setSelected] = useState(null)
  const [summary, setSummary] = useState('')
  const [reviewed, setReviewed] = useState(false)
  const [draftStatus, setDraftStatus] = useState('idle')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const offer = preview?.options.find(choice => choice.id === selected)
  const locale = language === 'ar' ? 'ar-JO' : 'en-JO'
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'JOD', maximumFractionDigits: 2 })
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' })

  async function prepareDraft() {
    setDraftStatus('loading')
    setReviewed(false)
    try {
      await api.get('/sanctum/csrf-cookie')
      const { data } = await api.post(endpoint + '/summary')
      setSummary(current => current === summary ? data.data.summary : current)
      setDraftStatus(data.data.generated ? 'generated' : 'fallback')
    } catch (failure) {
      if ([401, 419].includes(failure.response?.status)) expireSession()
      setDraftStatus('error')
    }
  }

  function choose(id) {
    setSelected(id)
    setReviewed(false)
    if (draftStatus === 'idle' && !summary.trim()) prepareDraft()
  }

  async function submit(event) {
    event.preventDefault()
    if (!offer || !reviewed || !summary.trim() || saving || draftStatus === 'loading') return
    setSaving(true)
    setError('')
    try {
      await api.get('/sanctum/csrf-cookie')
      const { data } = await api.post(endpoint, {
        offer_id: offer.id,
        date: offer.appointment.date,
        availability_id: offer.appointment.availability_id,
        start_time: offer.appointment.start_time,
        quoted_price: offer.price,
        quoted_duration: offer.duration_minutes,
        replacement_summary: summary.trim(),
      })
      navigate('/profile/bookings?booking=' + data.data.id, { replace: true, state: { booked: true } })
    } catch (failure) {
      const { status, data } = failure.response ?? {}
      if ([401, 419].includes(status)) expireSession()
      else {
        setError(data?.message || 'Could not send the replacement request.')
        if ([404, 409].includes(status)) {
          setSelected(null)
          setReviewed(false)
          query.retry()
        }
      }
    } finally {
      setSaving(false)
    }
  }

  return <div className="replacement-page">
    <header className="replacement-hero">
      <Link to={'/profile/bookings?booking=' + bookingId}>{t('Back to bookings')}</Link>
      <h1>{t('Continue my request')}</h1>
      {preview && <p dir="auto">{preview.service} · {preview.area}</p>}
    </header>
    <CustomerQueryState query={query} loading="Finding alternative technicians." error="Could not load replacement options." />
    {error && <p className="dashboard-message" role="alert">{t(error)}</p>}
    {preview && <>
      <section className="dashboard-panel replacement-deposit" aria-labelledby="previous-deposit-title">
        <h2 id="previous-deposit-title">{t('Original booking deposit')}</h2>
        {preview.payment_status === 'refunded'
          ? <p>{t('Refund recorded')}{preview.refund_amount !== null && <> · <bdi>{money.format(preview.refund_amount)}</bdi></>}</p>
          : <p>{t(preview.payment_status === 'paid' ? 'Previous deposit is still recorded as paid.' : 'No deposit was collected for the original booking.')}</p>}
        <BookingNotice><p>{t('The new booking has its own deposit, due after technician approval.')}</p></BookingNotice>
      </section>
      {preview.replacement_id ? <section className="dashboard-panel">
        <p>{t('A replacement request already exists for this booking.')}</p>
        <Link className="site-text-link" to={'/profile/bookings?booking=' + preview.replacement_id}>{t('View replacement booking')}</Link>
      </section> : preview.options.length === 0 ? <p className="dashboard-message" role="status">
        {t('No alternative technician covering this area has a slot in the next 30 days.')}
      </p> : <form onSubmit={submit} className="replacement-form" aria-busy={saving}>
        <fieldset className="replacement-options">
          <legend>{t('Choose an alternative technician')}</legend>
          <div className="replacement-grid">
            {preview.options.map(choice => (
              <label className="replacement-option" key={choice.id}>
                <input type="radio" name="replacement-offer" checked={choice.id === selected}
                  disabled={saving} required onChange={() => choose(choice.id)} />
                <strong><bdi>{choice.technician}</bdi></strong>
                <dl>
                  <div><dt>{t('Price')}</dt><dd><bdi>{money.format(choice.price)}</bdi></dd></div>
                  <div><dt>{t('Estimated new deposit')}</dt><dd>{choice.deposit === null ? t('Pending admin settings') : <bdi>{money.format(choice.deposit)}</bdi>}</dd></div>
                  <div><dt>{t('Earliest appointment (Amman)')}</dt><dd>
                    <bdi>{date.format(new Date(choice.appointment.date + 'T00:00:00Z'))}</bdi>{' '}
                    <bdi dir="ltr">{choice.appointment.start_time.slice(0, 5)} – {choice.appointment.end_time.slice(0, 5)}</bdi>
                  </dd></div>
                </dl>
              </label>
            ))}
          </div>
        </fieldset>
        {offer && <section className="dashboard-panel replacement-draft" aria-labelledby="replacement-summary-title">
          <h2 id="replacement-summary-title">{t('Review the request summary')}</h2>
          <p>{t('The new technician will see the summary you approve below.')}</p>
          {draftStatus === 'loading' && <p role="status">{t('Preparing a summary locally…')}</p>}
          {draftStatus === 'generated' && <small>{t('Draft prepared by AI. Check the facts before sending.')}</small>}
          {['fallback', 'error'].includes(draftStatus) && <small role="status">{t('AI is unavailable. Review or write the summary yourself.')}</small>}
          <label className="admin-record-field" htmlFor="replacement-summary">{t('Summary for the new technician')}</label>
          <textarea id="replacement-summary" rows={5} required maxLength={1000} dir="auto"
            disabled={saving} value={summary} onChange={event => { setSummary(event.target.value); setReviewed(false) }} />
          <label className="replacement-review">
            <input type="checkbox" required checked={reviewed} disabled={saving || draftStatus === 'loading'}
              onChange={event => setReviewed(event.target.checked)} />
            {t('I reviewed the summary and agree to send it to the new technician.')}
          </label>
          {['fallback', 'error'].includes(draftStatus) && <button type="button" className="customer-action"
            disabled={saving} onClick={prepareDraft}>{t('Try the AI summary again')}</button>}
          <button type="submit" className="customer-action"
            disabled={saving || !reviewed || !summary.trim() || draftStatus === 'loading'}>
            {t(saving ? 'Sending request…' : 'Send replacement request')}
          </button>
        </section>}
      </form>}
    </>}
  </div>
}
