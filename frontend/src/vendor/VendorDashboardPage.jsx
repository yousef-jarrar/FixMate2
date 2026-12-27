import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import useAuth from '../useAuth'
import useAdminQuery from '../admin/useAdminQuery'
import { useAdminLocale } from '../admin/adminLocale'
import AdminIcon from '../admin/shared/AdminIcon'
import { label } from '../admin/shared/adminDisplay'
import { bookingUrls } from '../api/bookings'
import { formatBookingAppointment } from '../shared/bookingAppointment'
import BookingCallLink from '../shared/BookingCallLink'
import CardSkeleton from '../shared/CardSkeleton'
import useVendorRecords from './useVendorRecords'
import VendorPerformance from './VendorPerformance'
import styles from './vendor-home.module.css'

const bookings = '/vendor/bookings'
const repair = '/vendor/dispatch'
const bookingLink = visit => bookings + '?q=' + visit.id + (visit.past ? '&view=past' : '')

function Countdown({ start }) {
  const { language } = useAdminLocale()
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const seconds = Math.max(0, Math.floor((Date.parse(start) - now) / 1000))
  if (!seconds) return <strong>{language === 'ar' ? 'حان موعد الزيارة' : 'Visit due'}</strong>
  const time = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
  return <span role="timer">{language === 'ar' ? 'تبدأ بعد' : 'Starts in'} <bdi dir="ltr">{time.map(n => String(n).padStart(2, '0')).join(':')}</bdi></span>
}

function Visit({ visit }) {
  const { t, language } = useAdminLocale()
  const time = visit && formatBookingAppointment(visit, language)
  return <section className={styles.panel}>
    <header><h2>{t('Next visit')}</h2>{visit && <Countdown start={visit.starts_at} />}</header>
    {visit ? <>
      <div className={styles.person}>
        <span className={styles.avatar}>{visit.customer_name.split(/\s+/).slice(0, 2).map(part => part[0]).join('')}</span>
        <div><strong dir="auto">{visit.service_name}</strong><p><bdi>{visit.customer_name}</bdi> · {t(label(visit.status))}</p></div>
      </div>
      <p className={styles.line}><AdminIcon name="bookings" size={17} />{time.date} · <bdi>{time.time}</bdi></p>
      {visit.visit_area && <p className={styles.line}><AdminIcon name="pin" size={17} />{visit.visit_area}</p>}
      <div className={styles.links}>
        <Link to={bookingLink(visit)}>{t('View booking')}</Link>
        <BookingCallLink phone={visit.contact_phone} label={t('Call customer')} />
        {visit.can_message && <Link to={'/vendor/messages/booking-' + visit.id}>{t('Message customer')}</Link>}
        {visit.location && <a href={'https://www.openstreetmap.org/?mlat=' + visit.location.latitude + '&mlon=' + visit.location.longitude + '#map=17/' + visit.location.latitude + '/' + visit.location.longitude} target="_blank" rel="noreferrer">{t('Open location')}</a>}
      </div>
    </> : <div className={styles.empty}><AdminIcon name="bookings" size={28} /><p>{t('No upcoming visits.')}</p><Link to="/vendor/availability">{t('Set working hours')}</Link></div>}
  </section>
}

function Actions({ pending, quick, refresh }) {
  const { t, language } = useAdminLocale()
  const [notice, setNotice] = useState('')
  const saving = pending.saving || quick.saving
  async function decide(item, rapid, accept) {
    setNotice('')
    const done = rapid
      ? await quick.change('post', accept ? item.id : item.id + '/decline')
      : await pending.change('patch', item.id, { status: accept ? 'approved' : 'rejected' })
    if (done) setNotice(language === 'ar' ? 'تم تحديث الطلب' : 'Request updated')
    refresh()
  }
  return <section className={styles.panel}>
    <header><h2>{t('Needs attention')}</h2><button type="button" onClick={refresh} disabled={saving}>{t('Refresh requests')}</button></header>
    {[quick, pending].map((records, index) => {
      const rapid = index === 0
      const { items, pagination, error, loading } = records.listing
      const url = rapid ? repair : bookings + '?status=pending'
      return <div className={styles.group} key={url}>
        <Link to={url}>{t(rapid ? 'Quick repair requests' : 'Pending bookings')} <bdi>{pagination?.total ?? '–'}</bdi></Link>
        {loading && <small>{t('Loading.')}</small>}
        {(error || records.error) && <p role="alert">{t(error || records.error)}</p>}
        {items?.slice(0, 2).map(item => <div key={item.id} className={styles.task}>
          <div><strong>{rapid ? item.service?.name : item.service_name}</strong>
            <small><bdi>#{item.id}</bdi> · {rapid ? item.area + ' · ' + item.max_price + ' ' + t('JOD') : item.customer_name + ' · ' + formatBookingAppointment(item, language).date + ' · ' + formatBookingAppointment(item, language).time}</small>
          </div>
          <button disabled={saving} onClick={() => decide(item, rapid, true)}>{language === 'ar' ? 'قبول' : 'Accept'}</button>
          {(!rapid || item.targeted) && <button disabled={saving} onClick={() => decide(item, rapid, false)}>{language === 'ar' ? 'رفض' : 'Decline'}</button>}
        </div>)}
      </div>
    })}
    {notice && <small role="status">{notice}</small>}
  </section>
}

function Schedule({ today }) {
  const { language, t } = useAdminLocale()
  return <section className={styles.panel}>
    <header><h2>{language === 'ar' ? 'زيارات اليوم' : 'Today’s visits'}</h2><Link to={bookings}>{t('View all bookings')}</Link></header>
    {today.length ? <ol className={styles.timeline}>{today.map(item => <li key={item.id} data-status={item.status}>
      <Link to={bookingLink(item)}><bdi>{formatBookingAppointment(item, language).time}</bdi><strong>{item.service_name}</strong><small>{t(label(item.status))}</small></Link>
    </li>)}</ol> : <div className={styles.empty}><AdminIcon name="bookings" size={26} />{language === 'ar' ? 'ما عندك زيارات مجدولة اليوم' : 'No visits scheduled today'}</div>}
  </section>
}

export default function VendorDashboardPage() {
  const { t, language } = useAdminLocale()
  const { user, expireSession } = useAuth()
  const summary = useAdminQuery('/api/vendor/dashboard', expireSession)
  const pending = useVendorRecords(bookingUrls.vendorBookings, '?status=pending&view=current')
  const quick = useVendorRecords(bookingUrls.vendorDispatch, '?view=open')
  const { retry } = summary
  const { reload: reloadPending } = pending
  const { reload: reloadQuick } = quick
  const [now, setNow] = useState(Date.now)
  function refresh() {
    retry()
    reloadPending()
    reloadQuick()
    setNow(Date.now())
  }
  useEffect(() => {
    function update() {
      if (!document.hidden) {
        retry()
        reloadPending()
        reloadQuick()
        setNow(Date.now())
      }
    }
    const timer = setInterval(update, 30000)
    window.addEventListener('focus', update)
    return () => { clearInterval(timer); window.removeEventListener('focus', update) }
  }, [retry, reloadPending, reloadQuick])
  const data = summary.data?.data ?? summary.latestData?.data
  const ar = language === 'ar'
  const zone = { timeZone: 'Asia/Amman' }
  const date = new Intl.DateTimeFormat(language + '-JO', { ...zone, dateStyle: 'full' }).format(now)
  const morning = Number(new Intl.DateTimeFormat('en-GB', { ...zone, hour: '2-digit', hourCycle: 'h23' }).format(now)) < 12
  const status = { working: ar ? 'ضمن ساعات العمل' : 'On duty', busy: ar ? 'في زيارة' : 'On a visit', off: ar ? 'خارج الدوام' : 'Off duty' }
  return <div className={styles.home}>
    <header data-vendor-banner="" className={styles.hero}>
      <Link to="/vendor/account" className={styles.avatar} aria-label={t('Technician account')}>{user.photo_url ? <img alt="" src={user.photo_url} /> : user.first_name?.[0]}</Link>
      <div><h1>{ar ? (morning ? 'صباح الخير، ' : 'مساء الخير، ') : (morning ? 'Good morning, ' : 'Good afternoon, ')}<bdi>{user.first_name}</bdi></h1>
        <p>{date} · {t('Jordan time')}</p>
        {data && <div className={styles.summary}>
          <Link to={bookings}>{ar ? 'زيارات اليوم' : 'Today’s visits'} <b>{data.today.length}</b></Link>
          <Link to={bookings + '?status=pending'}>{t('Pending bookings')} <b>{data.pending_bookings}</b></Link>
          <Link to="/vendor/services">{t('Active offers')} <b>{data.active_offers}</b></Link>
        </div>}
      </div>
      <Link className={styles.duty} to="/vendor/availability" data-duty={data?.work_status}>{status[data?.work_status] ?? t('Availability')}</Link>
    </header>
    {['error','forbidden'].includes(summary.status) && <p role="alert">{t('The dashboard could not be loaded.')} <button onClick={refresh}>{t('Try again')}</button></p>}
    <VendorPerformance user={user} schedule={data && <Schedule today={data.today} />}>
      <div className={styles.pair}>
        {data ? <Visit visit={data.next_visit} /> : <CardSkeleton label={t('Loading bookings.')} count={1} />}
        <Actions quick={quick} pending={pending} refresh={refresh} />
      </div>
    </VendorPerformance>
  </div>
}
