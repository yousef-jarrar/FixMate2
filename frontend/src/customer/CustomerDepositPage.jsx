import StripePaymentForm from './StripePaymentForm'
import adminStyles from '../admin/admin.module.css'
import bookingNoticeStyles from '../shared/booking-notice.module.css'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'
import BookingNotice from '../shared/BookingNotice'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import useAdminQuery from '../admin/useAdminQuery'
import { bookingUrls } from '../api/bookings'
import { bookingAlert } from '../shared/bookingDialogs'
import useSiteLanguage from '../shared/useSiteLanguage'
import useAuth from '../useAuth'
import CustomerQueryState from './CustomerQueryState'
import checkoutStyles from './checkout.module.css'

export default function CustomerDepositPage() {
  const { t, language } = useSiteLanguage()
  const { expireSession } = useAuth()
  const { bookingId } = useParams()
  const [search] = useSearchParams()
  const balance = search.get('phase') === 'balance'
  const navigate = useNavigate()
  const bookingLink = '/profile/bookings?booking=' + encodeURIComponent(bookingId)
  const invoiceLink = '/profile/bookings/' + encodeURIComponent(bookingId) + '/invoice'
  const query = useAdminQuery(bookingUrls.customerBookingQuery(bookingId), expireSession)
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

  const paid = useCallback(async () => {
    await bookingAlert({
      titleText: language === 'ar' ? (balance ? 'تم دفع المبلغ المتبقي' : 'تم دفع العربون') : (balance ? 'Remaining balance paid' : 'Deposit paid'),
      text: language === 'ar' ? (balance ? 'اكتملت الزيارة وسُدّد المبلغ بالكامل.' : 'تم تأكيد الحجز.') : (balance ? 'The visit is complete and paid in full.' : 'Booking confirmed.'),
      icon: 'success',
      confirmButtonText: language === 'ar' ? 'عرض الفاتورة' : 'View invoice',
      confirmButtonColor: '#123a40',
    })
    navigate(invoiceLink, { replace: true })
  }, [balance, language, navigate, invoiceLink])

  return <div className={checkoutStyles['payment-page']}>
    <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to={bookingLink}>{t('My bookings')}</Link>
    <header className={`${checkoutStyles['payment-heading']} ${bookingNoticeStyles['payment-heading']}`}>
      <h1>{t(balance ? 'Pay the remaining balance' : 'Confirm booking and pay')}</h1>
      <BookingNotice><p>{t(balance ? 'Pay the remaining amount after the visit is complete.' : 'Pay the deposit to confirm the booking.')}</p></BookingNotice>
    </header>
    <CustomerQueryState query={query} loading="Loading bookings." error="Could not load your bookings." />
    {query.status === 'ready' && !booking && <p role="status">{t('Booking unavailable.')}</p>}
    {booking && <div className={checkoutStyles['payment-grid']} aria-busy={busy}>
      <section className={`${adminStyles['dashboard-panel']} ${checkoutStyles['payment-panel']}`} data-dashboard-panel="">
        <h2>{t('Booking summary')}</h2>
        <dl className={checkoutStyles['payment-summary']}>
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
      <section className={`${adminStyles['dashboard-panel']} ${checkoutStyles['payment-panel']}`} data-dashboard-panel="">
        <h2>{t('Payment confirmation')}</h2>
        <div className={checkoutStyles['payment-amount']}><span>{t(balance ? 'Remaining balance' : 'Deposit')}</span>
          <strong>{payableAmount === null ? '—' : <bdi>{money.format(payableAmount)}</bdi>}</strong>
        </div>
        {canPay ? <StripePaymentForm key={[booking.id, balance, language, payableAmount].join('-')}
          bookingId={booking.id} phase={balance ? 'balance' : 'deposit'} amount={payableAmount}
          formatted={money.format(payableAmount)} secondsLeft={secondsLeft} busy={busy} setBusy={setBusy} onPaid={paid} />
          : alreadyPaid ? <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to={invoiceLink}>{t('View invoice')}</Link>
          : <p role="status">{t(booking.status === 'expired' || secondsLeft === 0 ? 'The deposit payment window ended.'
            : balance ? 'Both parties must confirm completion before the remaining balance can be paid.'
              : booking.awaiting_deposit && booking.deposit_amount === null ? 'The admin has not set the deposit percentage yet.'
                : 'This booking is not awaiting payment.')}</p>}
      </section>
    </div>}
  </div>
}
