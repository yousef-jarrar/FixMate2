import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { accountApi, accountKey } from '../store/accountApi'
import useAuth from '../useAuth'
import useSiteLanguage from './useSiteLanguage'
import { adminDate } from '../admin/shared/adminDisplay'
import RecordPagination from './RecordPagination'
import styles from './support.module.css'

function useMessages(recordId, page) {
  const { user, expireSession } = useAuth()
  const query = accountApi.useMessagesQuery({
    account: accountKey(user), admin: user.role === 'admin', recordId, page,
  }, { pollingInterval: recordId ? 10000 : 20000, refetchOnMountOrArgChange: true })
  const status = query.error?.status
  useEffect(() => {
    if (status === 401 || status === 419) expireSession()
  }, [status, expireSession])
  return query
}

export default function SupportMessagesPage() {
  const { recordId } = useParams()
  return <div className={styles.workspace} data-open={Boolean(recordId)}>
    <Inbox />
    {recordId && <div className={styles.chat}><Conversation key={recordId} /></div>}
  </div>
}

function Inbox() {
  const { t } = useSiteLanguage()
  const { recordId } = useParams()
  const base = '/profile'
  const [page, setPage] = useState(1)
  const { currentData: inbox, isError, refetch } = useMessages(null, page)
  return <section className={styles.panel}>
    <header><h1>{t('Messages')}</h1></header>
    <nav className={styles.links}>
      <Link to="/contact">{t('Contact support')}</Link>
      <Link to={base + '/bookings'}>{t('Choose a booking')}</Link>
    </nav>
    {isError && <button onClick={refetch}>{t('Try again')}</button>}
    {!inbox && !isError && <p>{t('Loading…')}</p>}
    {inbox?.data.length === 0 && <p>{t('No conversations yet.')}</p>}
    <div className={styles.list}>{inbox?.data.map(item => {
      const id = item.booking_id ? 'booking-' + item.booking_id : String(item.id)
      return <Link key={item.id} className={styles.row} aria-current={id === recordId ? 'page' : undefined} to={base + '/messages/' + id}>
        <strong><bdi>{item.peer || t('Support team')}</bdi></strong>
        <small>{adminDate(item.last_activity)}</small>
        <span><bdi>{item.subject}</bdi> · <bdi>{item.preview}</bdi></span>
      </Link>
    })}</div>
    {inbox?.last_page > 1 && <RecordPagination pagination={inbox} onPageChange={setPage} label="Messages" />}
  </section>
}

export function Conversation({ children, backSearch }) {
  const { t } = useSiteLanguage()
  const { user, expireSession } = useAuth()
  const { recordId } = useParams()
  const { search } = useLocation()
  const { currentData, isError, refetch } = useMessages(recordId)
  const [reply, { isLoading, error }] = accountApi.useReplyMutation()
  const [draft, setDraft] = useState('')
  const log = useRef(null)
  const admin = user.role === 'admin'
  const thread = currentData?.data
  const lastId = thread?.replies.at(-1)?.id ?? thread?.id
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [lastId])

  async function send(event) {
    event.preventDefault()
    if (!draft.trim() || isLoading) return
    const result = await reply({ account: accountKey(user), recordId, admin, message: draft.trim() })
    if (!result.error) setDraft('')
    else if (result.error.status === 403) refetch()
    else if ([401, 419].includes(result.error.status)) expireSession()
  }

  const back = admin ? '/admin/messages' : user.role === 'vendor' ? '/vendor/messages' : '/profile/messages'
  return <>
    <Link className={styles.back} to={{ pathname: back, search: backSearch ?? search }}>{t('Back to messages')}</Link>
    {isError && <p role="alert">{t('Could not load conversation.')} <button onClick={refetch}>{t('Try again')}</button></p>}
    {!thread && !isError && <p>{t('Loading…')}</p>}
    {thread && <div className={admin ? styles.split : undefined}>
      <section className={styles.panel}>
        <header><h1><bdi>{thread.subject}</bdi></h1><small>{thread.peer && <bdi>{thread.peer} · </bdi>}#{thread.booking_id || thread.id}</small></header>
        <div className={styles.log} role="log" ref={log}>
          {thread.id && [thread, ...thread.replies].map(item =>
            <article key={item.id} data-own={item.mine}>
              <header><strong><bdi>{item.mine ? t('You') : thread.peer || (admin && !item.staff ? thread.sender_name : t('Support team'))}</bdi></strong>
                <small>{adminDate(item.created_at)}</small></header>
              <p dir="auto">{item.message}</p>
            </article>)}
        </div>
        {!thread.can_reply ? <p role="status">{t('This booking conversation is read-only.')}</p> : <form onSubmit={send}>
          <label>
            <textarea aria-label={t('Your reply')} placeholder={t('Your reply')} dir="auto" rows={1} maxLength={5000} required value={draft} onChange={event => setDraft(event.target.value)} disabled={isLoading} />
          </label>
          {error && <p role="alert">{t(error.status === 429 ? 'Too many messages. Please try again in a minute.' : 'Could not send your message. Please try again.')}</p>}
          <button disabled={isLoading || !draft.trim()}>{t(isLoading ? 'Sending…' : 'Send reply')}</button>
        </form>}
      </section>
      {children?.(thread)}
    </div>}
  </>
}
