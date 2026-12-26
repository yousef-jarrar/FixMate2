import useSiteLanguage from '../shared/useSiteLanguage'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { sendContactMessage } from '../api/contact'
import useAuth from '../useAuth'
import AdminIcon from '../admin/shared/AdminIcon'
import siteStyles from './site.module.css'

const bookingLinks = {
  customer: '/profile/bookings',
  vendor: '/vendor/bookings',
  admin: '/admin/bookings',
}

export default function ContactPage() {
  const { t } = useSiteLanguage()
  const { user, checking, expireSession } = useAuth()
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const bookings = bookingLinks[user?.role]

  async function submit(event) {
    event.preventDefault()
    if (sending) return
    const form = event.currentTarget
    const message = Object.fromEntries(new FormData(form))
    setSending(true)
    setError('')
    setSent(false)

    try {
      await sendContactMessage(message)
      form.reset()
      setSent(true)
    } catch (failure) {
      const { status, data } = failure.response ?? {}
      if (status === 401 || status === 419) expireSession()
      else if (status === 422) setError(Object.values(data?.errors ?? {}).flat()[0] || 'Check your message and try again.')
      else if (status === 429) setError('Too many messages. Please try again in a minute.')
      else setError('Could not send your message. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className={`${siteStyles['site-wrap']} ${siteStyles['site-section']} ${siteStyles['site-contact-layout']}`} aria-labelledby="contact-title">
      <header className={siteStyles['site-contact-intro']}>
        <h1 id="contact-title">{t('How can we help?')}</h1>
        <p>{t('Send us a question about your account, a service, or a booking.')}</p>
      </header>
      <div className={siteStyles['site-contact']}>
        {checking ? <p role="status">{t('Checking your session.')}</p> : user ? (
          <form onSubmit={submit} aria-busy={sending}>
            <label>{t('Subject')}<input name="subject" maxLength={255} required disabled={sending} dir="auto" /></label>
            <label>{t('Message')}<textarea name="message" rows={4} maxLength={5000} required disabled={sending} dir="auto" aria-describedby="contact-booking-hint" /></label>
            <p id="contact-booking-hint" className={siteStyles['site-contact-hint']}>{t('If this is about a booking, include its reference number.')}</p>
            <div className={siteStyles['site-contact-actions']}>
              <button className={siteStyles['site-button']} data-site-button="" disabled={sending}>{sending ? t('Sending…') : t('Send message')}</button>
              {error && <p className={siteStyles['site-error']} role="alert">{t(error)}</p>}
              {sent && <p className={siteStyles['site-contact-success']} role="status"><AdminIcon name="check" size={17} />{t('Your message was sent to Tekram support.')}</p>}
            </div>
          </form>
        ) : (
          <div className={siteStyles['site-contact-actions']}>
            <p>{t('Sign in to send a message to support.')}</p>
            <Link className={siteStyles['site-button']} data-site-button="" to="/login" state={{ returnTo: '/contact' }}>{t('Sign in')}</Link>
          </div>
        )}
      </div>
      <nav className={siteStyles['site-contact-links']} aria-label={t('Help and contact')}>
        <Link to="/faq">{t('FAQs')}<AdminIcon name="next" size={16} /></Link>
        {user && <Link to={user.role === 'vendor' ? '/vendor/messages' : '/profile/messages'}>{t('Messages')}<AdminIcon name="messages" size={16} /></Link>}
        {bookings && <Link to={bookings}>{t(user.role === 'customer' ? 'My bookings' : 'Bookings')}<AdminIcon name="next" size={16} /></Link>}
      </nav>
    </section>
  )
}
