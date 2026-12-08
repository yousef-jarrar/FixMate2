import BookingNotice from '../shared/BookingNotice'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import useAdminQuery from '../admin/useAdminQuery'
import { api } from '../api'
import { bookingAlert } from '../shared/bookingDialogs'
import useSiteLanguage from '../shared/useSiteLanguage'
import useAuth from '../useAuth'
import CustomerQueryState from './CustomerQueryState'
import './checkout.css'

export default function CustomerDepositPage() {
  const { t, language } = useSiteLanguage()
  const { expireSession } = useAuth()
  const { bookingId } = useParams()
  const [search] = useSearchParams()
  const balance = search.get('phase') === 'balance'
  const navigate = useNavigate()
  const bookingLink = '/profile/bookings?booking=' + encodeURIComponent(bookingId)
  const invoiceLink = '/profile/bookings/' + encodeURIComponent(bookingId) + '/invoice'
  const query = useAdminQuery('/api/customer/bookings?booking=' + encodeURIComponent(bookingId), expireSession)
  const booking = query.data?.data[0]
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now)
  const locale = language === 'ar' ? 'ar-JO' : 'en-JO'
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'JOD', minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const deadline = !balance && booking?.can_pay ? Date.parse(booking.payment_deadline) : null
  const secondsLeft = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null
  const payableAmount = balance ? booking?.balance_due : booking?.deposit_amount
  const canPay = balance ? booking?.can_pay_balance : booking?.can_pay && secondsLeft > 0
  const alreadyPaid = balance ? Boolean(booking?.balance_paid_at) : booking?.payment_status === 'paid'

  useEffect(() => {
    if (!deadline) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [deadline])

  async function pay(event) {
    event.preventDefault()
    if (busy || !canPay) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    try {
      await api.get('/sanctum/csrf-cookie')
      await api.post('/api/customer/bookings/' + encodeURIComponent(booking.id) + '/checkout', {
        ...fields, phase: balance ? 'balance' : 'deposit', amount: payableAmount,
      })
      await bookingAlert({
        titleText: t(balance ? 'Remaining balance paid' : 'Deposit paid'),
        text: t(balance ? 'The test balance payment was recorded and the visit is complete.' : 'Demo deposit paid. The booking is confirmed.'),
        icon: 'success',
        confirmButtonText: t('View invoice'),
        confirmButtonColor: '#1d3859',
      })
      navigate(invoiceLink, { replace: true })
    } catch (failure) {
      if ([401, 419].includes(failure.response?.status)) {
        expireSession()
        return
      }
      if (failure.response?.status === 409) query.retry()
      await bookingAlert({
        titleText: t('Could not record payment.'),
        text: t(Object.values(failure.response?.data?.errors ?? {}).flat()[0] || failure.response?.data?.message || 'Try again'),
        icon: 'error',
      })
    } finally {
      setBusy(false)
    }
  }

  return <div className="payment-page">
    <Link className="site-text-link" to={bookingLink}>{t('My bookings')}</Link>
    <header className="payment-heading">
      <h1>{t(balance ? 'Pay the remaining balance' : 'Confirm booking and pay')}</h1>
      <BookingNotice><p>{t(balance ? 'Pay the remaining amount after the visit is complete.' : 'Pay the deposit to confirm the booking.')}</p></BookingNotice>
    </header>
    <CustomerQueryState query={query} loading="Loading bookings." error="Could not load your bookings." />
    {query.status === 'ready' && !booking && <p role="status">{t('Booking unavailable.')}</p>}
    {booking && <div className="payment-grid" aria-busy={busy}>
      <section className="dashboard-panel payment-panel">
        <h2>{t('Booking summary')}</h2>
        <dl className="payment-summary">
          <div><dt>{t('Service')}</dt><dd dir="auto">{booking.service_name}</dd></div>
          <div><dt>{t('Technician')}</dt><dd dir="auto">{booking.technician}</dd></div>
          <div><dt>{t('Appointment (Amman)')}</dt><dd><bdi>{booking.booking_date} · {booking.start_time.slice(0, 5)}</bdi></dd></div>
          {Number(booking.rapid_fee) > 0 && <>
            <div><dt>{t('Service price')}</dt><dd><bdi>{money.format(Number(booking.original_price) - Number(booking.rapid_fee))}</bdi></dd></div>
            <div><dt>{t('Quick repair fee')}</dt><dd><bdi>{money.format(booking.rapid_fee)}</bdi></dd></div>
          </>}
          <div><dt>{t('Total service price')}</dt><dd><bdi>{money.format(booking.original_price)}</bdi></dd></div>
          {balance ? <div><dt>{t('Paid deposit')}</dt><dd><bdi>{money.format(booking.paid_deposit_amount ?? 0)}</bdi></dd></div>
            : booking.deposit_amount !== null && <div><dt>{t('Remaining after deposit')}</dt><dd><bdi>{money.format(booking.balance_due)}</bdi></dd></div>}
        </dl>
      </section>
      <section className="dashboard-panel payment-panel">
        <h2>{t('Payment confirmation')}</h2>
        <div className="payment-amount"><span>{t(balance ? 'Remaining balance' : 'Deposit')}</span>
          <strong>{payableAmount === null ? '—' : <bdi>{money.format(payableAmount)}</bdi>}</strong>
        </div>
        {canPay ? <form onSubmit={pay} autoComplete="off" className="admin-record-form payment-form">
          <BookingNotice><p>{t('The test card is already filled in. No real money is charged.')}</p></BookingNotice>
          <label className="admin-record-field">{t('Name on the test card')}
            <input name="card_name" defaultValue={t('FixMate test card')} required maxLength={100} disabled={busy} />
          </label>
          <label className="admin-record-field">{t('Test card number')}
            <input name="card_number" defaultValue="4242 4242 4242 4242" dir="ltr" inputMode="numeric" readOnly />
          </label>
          <button type="submit" className="customer-action payment-submit" disabled={busy}>
            {t(busy ? 'Processing payment…' : 'Pay')} <bdi>{money.format(payableAmount)}</bdi>
          </button>
          {secondsLeft !== null && <p className="payment-deadline">{t('Time left to pay')} <bdi role="timer">{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}</bdi></p>}
        </form> : alreadyPaid ? <Link className="site-text-link" to={invoiceLink}>{t('View invoice')}</Link>
          : <p role="status">{t(booking.status === 'expired' || secondsLeft === 0 ? 'The deposit payment window ended.'
            : balance ? 'Both parties must confirm completion before the remaining balance can be paid.'
              : booking.awaiting_deposit && booking.deposit_amount === null ? 'The admin has not set the deposit percentage yet.'
                : 'This booking is not awaiting payment.')}</p>}
      </section>
    </div>}
  </div>
}
