import customerStyles from './customer.module.css'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'
import { Link, useParams } from 'react-router-dom'
import { bookingUrls } from '../api/bookings'
import useAdminQuery from '../admin/useAdminQuery'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import CustomerQueryState from './CustomerQueryState'
import { BrandLockup } from '../shared/Brand'
import checkoutStyles from './checkout.module.css'

export default function CustomerInvoicePage() {
  const { t, language } = useSiteLanguage()
  const { expireSession, user } = useAuth()
  const { bookingId } = useParams()
  const path = '/profile/bookings/' + encodeURIComponent(bookingId)
  const query = useAdminQuery(bookingUrls.customerBookingQuery(bookingId), expireSession)
  const booking = query.data?.data[0]
  const locale = language === 'ar' ? 'ar-JO' : 'en-JO'
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'JOD', minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Amman' })
  const total = Number(booking?.original_price)
  const balancePaid = Number(booking?.balance_paid_amount ?? 0)
  const paid = Math.min(total, Number(booking?.paid_deposit_amount ?? 0) + balancePaid)
  const remaining = Math.max(0, total - paid)

  return <div className={checkoutStyles['booking-invoice']}>
    <div className={checkoutStyles['invoice-actions']}>
      <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to={'/profile/bookings?booking=' + encodeURIComponent(bookingId)}>{t('View booking')}</Link>
      {booking?.deposit_paid_at && <button type="button" className={customerStyles['customer-action']} data-customer-action="" onClick={() => window.print()}>{t('Print or save PDF')}</button>}
    </div>
    <CustomerQueryState query={query} loading="Loading bookings." error="Could not load your bookings." />
    {query.status === 'ready' && !booking?.deposit_paid_at && <p role="status">{t('Invoice unavailable.')}</p>}
    {booking?.deposit_paid_at && <article className={checkoutStyles['invoice-paper']}>
      <header className={checkoutStyles['invoice-head']}>
        <div><h1><BrandLockup size={42} /></h1><p>{t('Booking invoice')}</p></div>
        <div><h2>{t('Invoice')}</h2><p><bdi>SH-{String(booking.id).padStart(6, '0')}</bdi></p>
          <p>{date.format(new Date(booking.deposit_paid_at))}</p>
          <strong>{t(booking.payment_status === 'refunded' ? 'Refunded' : remaining > 0 ? 'Partially paid' : 'Paid in full')}</strong>
        </div>
      </header>
      <div className={checkoutStyles['invoice-content']}>
        <div className={checkoutStyles['invoice-parties']}>
          <div><span>{t('Customer')}</span><strong dir="auto">{user.first_name} {user.last_name}</strong></div>
          <div><span>{t('Technician')}</span><strong dir="auto">{booking.technician}</strong></div>
        </div>
        <dl className={checkoutStyles['payment-summary']}>
          <div><dt>{t('Service')}</dt><dd dir="auto">{booking.service_name}</dd></div>
          <div><dt>{t('Appointment (Amman)')}</dt><dd><bdi>{booking.booking_date} · {booking.start_time.slice(0, 5)}</bdi></dd></div>
        </dl>
        <dl className={`${checkoutStyles['payment-summary']} ${checkoutStyles['invoice-totals']}`}>
          {Number(booking.rapid_fee) > 0 && <>
            <div><dt>{t('Service price')}</dt><dd><bdi>{money.format(total - Number(booking.rapid_fee))}</bdi></dd></div>
            <div><dt>{t('Quick repair fee')}</dt><dd><bdi>{money.format(booking.rapid_fee)}</bdi></dd></div>
          </>}
          <div><dt>{t('Total service price')}</dt><dd><bdi>{money.format(total)}</bdi></dd></div>
          <div><dt>{t('Paid deposit')}</dt><dd><bdi>{money.format(booking.paid_deposit_amount ?? 0)}</bdi></dd></div>
          {booking.balance_paid_at && <div><dt>{t('Balance payment')} <bdi>{date.format(new Date(booking.balance_paid_at))}</bdi></dt>
            <dd><bdi>{money.format(balancePaid)}</bdi></dd></div>}
          <div><dt>{t('Total paid')}</dt><dd><bdi>{money.format(paid)}</bdi></dd></div>
          {remaining > 0 && <div><dt>{t('Remaining balance')}</dt><dd><bdi>{money.format(remaining)}</bdi></dd></div>}
          {booking.payment_status === 'refunded' && <div><dt>{t('Demo refund')}</dt><dd><bdi>{money.format(Number(booking.refund_amount ?? 0))}</bdi></dd></div>}
        </dl>
        <p className={checkoutStyles['invoice-note']}>{t('Test card payment. No real money is charged.')}</p>
        {booking.can_pay_balance && <Link className={`${customerStyles['customer-action']} ${checkoutStyles['invoice-pay']}`} data-customer-action="" to={path + '/pay?phase=balance'}>{t('Pay the remaining balance')}</Link>}
      </div>
    </article>}
  </div>
}
