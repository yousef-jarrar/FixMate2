import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { accountApi, accountKey } from '../store/accountApi'
import { sendContactMessage } from '../api/contact'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import { Conversation } from '../shared/SupportMessagesPage'
import RecordPagination from '../shared/RecordPagination'
import AdminIcon from '../admin/shared/AdminIcon'
import { adminDate } from '../admin/shared/adminDisplay'
import styles from './vendor-messages.module.css'

export default function VendorMessagesPage() {
  const { recordId } = useParams()
  const [params, setParams] = useSearchParams()
  const { user, expireSession } = useAuth()
  const { t, language } = useSiteLanguage()
  const customers = recordId ? recordId.startsWith('booking-') : params.get('channel') === 'customers'
  const channel = customers ? 'customers' : 'support'
  const page = Number(params.get('page')) || 1
  const query = accountApi.useMessagesQuery({ account: accountKey(user), channel, page, language },
    { pollingInterval: 20000, refetchOnMountOrArgChange: true })
  const inbox = query.currentData
  const search = '?' + new URLSearchParams({ channel, page })
  const navigate = useNavigate()
  const [sending, setSending] = useState(false)
  const [failure, setFailure] = useState('')
  useEffect(() => {
    if (query.error?.status === 401) expireSession()
  }, [query.error, expireSession])

  async function submit(event) {
    event.preventDefault()
    if (sending) return
    setSending(true)
    setFailure('')
    try {
      const { id } = await sendContactMessage(Object.fromEntries(new FormData(event.currentTarget)))
      navigate('/vendor/messages/' + id, { replace: true })
      query.refetch()
    } catch (error) {
      if ([401, 419].includes(error.response?.status)) expireSession()
      else setFailure(error.response?.status === 429 ? 'Too many messages. Please try again in a minute.' : 'Could not send your message. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return <section className={styles.workspace}>
    <header data-vendor-banner="" className={styles.top}>
      <h1><AdminIcon name="messages" size={22} />{t('Messages')}</h1>
      <Link className={styles.action} to="/vendor/messages/new"><AdminIcon name="edit" size={17} />{t('Message administration')}</Link>
    </header>
    <nav className={styles.tabs}>
      <Link aria-current={!customers ? 'page' : undefined} to="/vendor/messages"><AdminIcon name="requests" size={18} />{t('Administration')}</Link>
      <Link aria-current={customers ? 'page' : undefined} to="/vendor/messages?channel=customers"><AdminIcon name="users" size={18} />{t('Customers')}</Link>
    </nav>
    <div className={styles.layout} data-open={Boolean(recordId)}>
      <aside className={styles.inbox}>
        {query.isError && <button onClick={query.refetch}>{t('Try again')}</button>}
        {!inbox && !query.isError && <p>{t('Loading…')}</p>}
        {customers && !!inbox?.available?.length && <label>{t('Message customer')}
          <select value="" onChange={event => navigate('/vendor/messages/booking-' + event.target.value + search)}>
            <option value="" disabled>{t('Choose a booking')}</option>
            {inbox.available.map(b => <option key={b.id} value={b.id}>#{b.id} · {b.customer} · {b.service}</option>)}
          </select>
        </label>}
        {inbox?.data.length === 0 && <p>{t(customers && !inbox.available?.length ? 'No active bookings to message.' : 'No conversations yet.')}</p>}
        {inbox?.data.map(item => {
          const id = customers ? 'booking-' + item.booking_id : String(item.id)
          return <Link key={item.id} className={styles.row} aria-current={id === recordId ? 'page' : undefined} to={'/vendor/messages/' + id + search}>
            <strong><bdi>{item.peer || item.subject}</bdi></strong><small>{adminDate(item.last_activity)}</small>
            <span dir="auto">{customers && '#' + item.booking_id + ' · '}{item.preview}</span>
          </Link>
        })}
        {inbox?.last_page > 1 && <RecordPagination pagination={inbox} onPageChange={page => setParams({ channel, page })} label="Messages" />}
      </aside>
      {recordId === 'new' ? <form className={styles.form} onSubmit={submit}>
        <h2>{t('Message administration')}</h2>
        <label>{t('Subject')}<input name="subject" dir="auto" required maxLength={255} disabled={sending} /></label>
        <label>{t('Message')}<textarea name="message" dir="auto" rows={4} required maxLength={5000} disabled={sending} /></label>
        {failure && <p role="alert">{t(failure)}</p>}
        <footer><button className={styles.action} disabled={sending}>{t(sending ? 'Sending…' : 'Send message')}</button>
          <Link to="/vendor/messages">{t('Back to messages')}</Link></footer>
      </form> : recordId && <div><Conversation key={recordId} backSearch={search} /></div>}
    </div>
  </section>
}
