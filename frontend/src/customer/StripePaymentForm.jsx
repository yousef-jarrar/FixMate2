import { useEffect, useRef, useState } from 'react'
import { loadStripe } from '@stripe/stripe-js/pure'
import { preparePayment, confirmPayment } from '../api/payments'
import useSiteLanguage from '../shared/useSiteLanguage'
import useAuth from '../useAuth'
import BookingNotice from '../shared/BookingNotice'
import TestCard from './TestCard'
import styles from './checkout.module.css'
import customerStyles from './customer.module.css'
import records from '../admin/shared/records.module.css'
import availability from '../vendor/vendor-availability.module.css'

const key = import.meta.env.VITE_STRIPE_KEY
let stripePromise

export default function StripePaymentForm({ bookingId, phase, amount, formatted, secondsLeft, onPaid, busy, setBusy }) {
  const { language, t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const ar = language === 'ar'
  const mount = useRef(null)
  const gateway = useRef(null)
  const [quote, setQuote] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal
    let payment
    function failed() {
      if (!signal.aborted) setError(ar ? 'تعذّر تحميل الدفع. راجع حالة الحجز أو أعد المحاولة.' : 'Could not load payment. Check the booking or try again.')
    }
    async function setup() {
      if (!key?.startsWith('pk_test_')) return failed()
      stripePromise ??= loadStripe(key)
      const [stripe, intent] = await Promise.all([stripePromise, preparePayment(bookingId, phase, amount, signal)])
      if (signal.aborted) return
      if (!stripe) return failed()
      setQuote(intent)
      if (['requires_capture', 'succeeded'].includes(intent.status)) {
        if (await confirmPayment(bookingId, intent.intent) && !signal.aborted) onPaid()
        return
      }
      const elements = stripe.elements({
        clientSecret: intent.client_secret,
        locale: ar ? 'ar' : 'en',
        appearance: { theme: 'stripe', variables: { colorPrimary: '#123a40', borderRadius: '10px', fontSizeBase: '16px' } },
      })
      payment = elements.create('payment', { layout: { type: 'accordion', defaultCollapsed: false }, wallets: { link: 'never', applePay: 'never', googlePay: 'never' } })
      gateway.current = { stripe, elements }
      payment.on('ready', () => { if (!signal.aborted) setReady(true) })
      payment.on('loaderror', failed)
      payment.mount(mount.current)
    }
    setup().catch(failure => {
      if (signal.aborted) return
      if ([401, 419].includes(failure.response?.status)) expireSession()
      else failed()
    })
    return () => {
      controller.abort()
      payment?.destroy()
      gateway.current = null
    }
  }, [amount, phase, bookingId, ar, attempt, expireSession, onPaid])

  async function pay(event) {
    event.preventDefault()
    if (!ready || busy || !gateway.current) return
    const { stripe, elements } = gateway.current
    setBusy(true)
    setError('')
    try {
      const result = await stripe.confirmPayment({
        elements, redirect: 'if_required',
        confirmParams: { return_url: window.location.href },
      })
      if (result.error) {
        setError(result.error.message || t('Try again'))
        return
      }
      if (!await confirmPayment(bookingId, result.paymentIntent.id)) throw new Error()
      await onPaid()
    } catch (failure) {
      if ([401, 419].includes(failure.response?.status)) return expireSession()
      setReady(false)
      setError(ar ? 'تعذّر التحقق من حالة الدفع. أعد التحقق قبل إدخال البطاقة مجددًا.' : 'Payment status is unclear. Check again before entering your card again.')
    } finally {
      setBusy(false)
    }
  }

  return <form onSubmit={pay} className={records['admin-record-form'] + ' ' + availability['admin-record-form'] + ' ' + styles['payment-form']}>
    <BookingNotice><p>{ar ? 'دفع تجريبي عبر Stripe بالدولار. لن تُخصم أموال حقيقية.' : 'Stripe test payment in USD. No real money will be charged.'}
      {quote && <> <bdi>{(quote.usd_cents / 100).toFixed(2)} USD</bdi> <bdi>(1 USD = 0.709 JOD)</bdi></>}</p></BookingNotice>
    <TestCard busy={busy} />
    <div ref={mount} className={styles.stripe} />
    {!ready && !error && <p role="status">{t('Loading…')}</p>}
    {error && <p role="alert">{error}</p>}
    {error && !ready ? <button type="button" className={styles['payment-submit']} onClick={() => {
      setError('')
      setQuote(null)
      setAttempt(n => n + 1)
    }}>{t('Try again')}</button> :
      <button type="submit" className={customerStyles['customer-action'] + ' ' + styles['payment-submit']} data-customer-action="" disabled={busy || !ready}>
        {t(busy ? 'Processing payment…' : 'Pay')} <bdi>{formatted}</bdi>
      </button>}
    {secondsLeft !== null && <p className={styles['payment-deadline']}>{t('Time left to pay')} <bdi role="timer">{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}</bdi></p>}
  </form>
}
