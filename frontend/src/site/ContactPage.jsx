import useSiteLanguage from '../shared/useSiteLanguage'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import useAuth from '../useAuth'

export default function ContactPage() {
  const { t } = useSiteLanguage()
  const { user, checking, expireSession } = useAuth()
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const message = Object.fromEntries(new FormData(form))
    setSending(true)
    setError('')
    setSent(false)

    try {
      await api.get('/sanctum/csrf-cookie')
      await api.post('/api/site/contact', message)
      form.reset()
      setSent(true)
    } catch (failure) {
      const { status, data } = failure.response ?? {}
      if (status === 401 || status === 419) expireSession()
      else if (status === 422) setError(Object.values(data.errors ?? {}).flat()[0] || 'Check your message and try again.')
      else if (status === 429) setError('Too many messages. Please try again in a minute.')
      else setError('Could not send your message. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="site-wrap site-section site-narrow">
      <header className="site-page-heading"><h1>{t('Contact FixMate')}</h1><p>{t('Send a question about your account, a service, or a booking. For a booking question, include its reference in your message.')}</p></header>
      {checking ? <p role="status">{t('Checking your session.')}</p> : user ? (
        <form className="site-contact" onSubmit={submit} aria-busy={sending}>
          <label>{t('Subject')}<input name="subject" maxLength={255} required disabled={sending} /></label>
          <label>{t('Message')}<textarea name="message" rows={6} maxLength={5000} required disabled={sending} /></label>
          {error && <p className="site-error" role="alert">{t(error)}</p>}
          {sent && <p role="status">{t('Your message was sent to FixMate support.')}</p>}
          <button className="site-button" disabled={sending}>{sending ? t('Sending…') : t('Send message')}</button>
        </form>
      ) : (
        <div className="site-callout">
          <p>{t('Sign in to send a message to support.')}</p>
          <Link className="site-button" to="/login" state={{ returnTo: '/contact' }}>{t('Sign in')}</Link>
        </div>
      )}
    </section>
  )
}
