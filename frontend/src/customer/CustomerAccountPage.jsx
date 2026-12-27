import EmptyIllustration from '../shared/EmptyIllustration'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useAdminQuery from '../admin/useAdminQuery'
import { profileUrls } from '../api/profiles'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import { useFavoriteList, useNotificationList } from '../shared/useAccountQuery'
import ConversationLink from '../shared/ConversationLink'
import BookingTimeline from '../shared/BookingTimeline'
import BookingCallLink from '../shared/BookingCallLink'
import { formatBookingAppointment } from '../shared/bookingAppointment'
import CustomerQueryState from './CustomerQueryState'
import CardSkeleton from '../shared/CardSkeleton'
import styles from './profile.module.css'

function Metrics({ summary }) {
  const { language, t } = useSiteLanguage()
  const favorites = useFavoriteList()
  const [progress, setProgress] = useState(1)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame
    const start = performance.now()
    function step(now) {
      const fraction = Math.min(1, Math.max(0, (now - start) / 650))
      setProgress(1 - (1 - fraction) ** 3)
      if (fraction < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    const timer = setTimeout(() => { cancelAnimationFrame(frame); setProgress(1) }, 850)
    return () => { clearTimeout(timer); cancelAnimationFrame(frame) }
  }, [])
  const cards = [
    ['Total bookings', summary.bookings, 'bookings', '/profile/bookings'],
    ['Completed visits', summary.completed, 'check'],
    ['Favorites', favorites.data?.meta?.total, 'heart', '/profile/favorites'],
    ['Quick repair requests', summary.rapid, 'tool', '/nearby#quick-history'],
  ]
  return <div className={styles.stats}>{cards.map(([label, value, icon, path]) => {
    const content = <><span><AdminIcon name={icon} size={21} /></span><div>{t(label)}
      <strong>{value == null ? '—' : Math.round(value * progress).toLocaleString(language + '-JO')}</strong></div></>
    return path ? <Link key={label} to={path}>{content}</Link> : <div key={label}>{content}</div>
  })}</div>
}

function NextVisit({ visit }) {
  const { language, t } = useSiteLanguage()
  const appointment = visit && formatBookingAppointment(visit, language)
  return <section className={styles.card}>
    <header><h2>{t('Next visit')}</h2>{visit && <Link to={'/profile/bookings?booking=' + visit.id}>{t('View booking')} <bdi>#{visit.id}</bdi></Link>}</header>
    {visit ? <>
      <div className={styles.visit}>
        <div>
          <h3 dir="auto">{visit.service_name}</h3>
          <p><AdminIcon name="bookings" size={16} />{appointment.date} <bdi>{appointment.time}</bdi></p>
          {visit.visit_area && <p><AdminIcon name="pin" size={16} /><bdi>{visit.visit_area}</bdi></p>}
        </div>
        <div className={styles.tech}>
          {visit.photo ? <img src={visit.photo} alt="" /> : <AdminIcon name="users" />}
          <div><bdi>{visit.technician}</bdi>{visit.rating != null && <small>★ {Number(visit.rating).toLocaleString(language + '-JO', { maximumFractionDigits: 1 })}</small>}</div>
        </div>
      </div>
      <BookingTimeline booking={visit} />
      <div className={styles.actions}>
        {visit.can_pay && <Link to={'/profile/bookings/' + visit.id + '/pay'}>{t('Pay deposit')}</Link>}
        {visit.can_message && <Link to={'/profile/messages/booking-' + visit.id}><AdminIcon name="messages" size={17} />{t('Message technician')}</Link>}
        <BookingCallLink phone={visit.contact_phone} label={t('Call technician')} />
      </div>
    </> : <div className={styles.empty}>
      <AdminIcon name="bookings" size={32} /><p>{t('No upcoming visits.')}</p>
      <Link to="/services">{t('Browse services')}</Link>
    </div>}
  </section>
}

function RecentActivity() {
  const { t, language } = useSiteLanguage()
  const notices = useNotificationList()
  return <section className={styles.card}>
    <header><h2>{t('Recent activity')}</h2><Link to="/profile/notifications">{t('View all notifications')}</Link></header>
    <CustomerQueryState query={notices} loading="Loading notifications." error="Could not load notifications." />
    {notices.data?.data.length === 0 && <p><EmptyIllustration type="bell" />{t('No notifications yet.')}</p>}
    {notices.data?.data.slice(0, 3).map(notice => {
      const content = <div className={styles.notice} data-unread={!notice.is_read}>
        <strong dir="auto">{notice.title}</strong>
        {notice.created_at && <time dateTime={notice.created_at}>{new Date(notice.created_at).toLocaleString(language + '-JO', {
          timeZone: 'Asia/Amman', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
        })}</time>}
        <p dir="auto">{notice.message}</p>
      </div>
      return notice.conversation_path
        ? <ConversationLink key={notice.id} notice={notice}>{content}</ConversationLink>
        : <Link key={notice.id} to={'/profile/notifications?notification=' + notice.id + '#notification-' + notice.id}>{content}</Link>
    })}
  </section>
}

export default function CustomerAccountPage() {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const query = useAdminQuery(profileUrls.overview, expireSession)
  const summary = query.data?.data
  if (query.status === 'loading') return <CardSkeleton label={t('Loading account details.')} count={4} />
  if (!summary) return <CustomerQueryState query={query} error="Could not load account details." />
  return <>
    <Metrics summary={summary} />
    <div className={styles.panels}><NextVisit visit={summary.next} /><RecentActivity /></div>
  </>
}
