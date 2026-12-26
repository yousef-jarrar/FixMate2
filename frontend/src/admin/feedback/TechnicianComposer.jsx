import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { messageTechnician, searchTechnicians } from '../../api/contact'
import { useAdminLocale } from '../adminLocale'
import AdminIcon from '../shared/AdminIcon'
import styles from './messages.module.css'

export default function TechnicianComposer({ onSessionExpired }) {
  const { t } = useAdminLocale()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [matches, setMatches] = useState(null)
  const [recipient, setRecipient] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const result = await searchTechnicians(query, controller.signal)
        if (!controller.signal.aborted) setMatches(result.data)
      } catch (failure) {
        if (controller.signal.aborted) return
        if (failure.response?.status === 401) onSessionExpired()
        else setError('Could not load technicians.')
      }
    }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, open, onSessionExpired])

  async function submit(event) {
    event.preventDefault()
    if (busy || !recipient) return
    setBusy(true)
    setError('')
    try {
      const thread = await messageTechnician(Object.fromEntries(new FormData(event.currentTarget)))
      navigate('/admin/messages/' + thread.id)
    } catch (failure) {
      if ([401, 419].includes(failure.response?.status)) onSessionExpired()
      else setError('Could not send your message. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <section className={styles.compose}>
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} disabled={busy}>
      <AdminIcon name={open ? 'close' : 'edit'} size={17} />{t(open ? 'Close' : 'Message a technician')}
    </button>
    {open && <form onSubmit={submit}>
      <label>{t('Search by technician name')}
        <input type="search" maxLength={100} value={query} disabled={busy} onChange={event => {
          setQuery(event.target.value)
          setMatches(null)
          setRecipient('')
          setError('')
        }} />
      </label>
      <label>{t('Choose a technician')}
        <select name="recipient_id" value={recipient} onChange={event => setRecipient(event.target.value)} required disabled={busy || !matches?.length}>
          <option value="" disabled>{t(!matches ? 'Loading…' : matches.length ? 'Choose a technician' : 'No records found.')}</option>
          {matches?.map(user => <option key={user.id} value={user.id}>{user.first_name} {user.last_name} · #{user.id}</option>)}
        </select>
      </label>
      <label>{t('Subject')}<input name="subject" dir="auto" required maxLength={255} disabled={busy} /></label>
      <label>{t('Message')}<textarea name="message" dir="auto" required maxLength={5000} rows={3} disabled={busy} /></label>
      {error && <p role="alert">{t(error)}</p>}
      <button disabled={busy || !recipient}>{t(busy ? 'Sending…' : 'Send message')}</button>
    </form>}
  </section>
}
