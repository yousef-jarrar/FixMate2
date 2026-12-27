import { useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import useAuth from '../useAuth'
import { accountApi, accountKey } from '../store/accountApi'
import useSiteLanguage from './useSiteLanguage'
import { Conversation } from './SupportMessagesPage'
import styles from './supportWidget.module.css'

export default function SupportWidget() {
  const { user } = useAuth()
  return user?.role === 'customer' ? <Chat key={accountKey(user)} /> : null
}

function Chat() {
  const { user, expireSession } = useAuth()
  const { language, direction, t } = useSiteLanguage()
  const theme = useSelector(state => state.preferences.siteTheme)
  const [open, setOpen] = useState(false)
  const [id, setId] = useState(null)
  const [question, setQuestion] = useState('')
  const [ask, { isLoading, error }] = accountApi.useSupportMutation()
  const launcher = useRef(null)
  const windowRef = useRef(null)

  async function start(message) {
    if (!message.trim() || isLoading) return
    setQuestion(message)
    const result = await ask({ account: accountKey(user), message: message.trim(), locale: language })
    if (result.data) {
      setId(String(result.data.id))
      setQuestion('')
    } else if ([401, 419].includes(result.error.status)) expireSession()
  }

  function minimize() {
    setOpen(false)
    requestAnimationFrame(() => launcher.current?.focus({ preventScroll: true }))
  }

  return <aside className={styles.widget} dir={direction} data-home-theme={theme}
    onKeyDown={event => { if (open && event.key === 'Escape') minimize() }}>
    <button ref={launcher} className={styles.launcher} hidden={open} onClick={() => {
      setOpen(true)
      requestAnimationFrame(() => windowRef.current?.focus({ preventScroll: true }))
    }}
      aria-label={t('Tekram support')} aria-controls="support-chat" aria-expanded={open}>
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.8 12c0 4.9-4 8.5-9 8.5-1.45 0-2.9-.3-4.1-.9L3 21l1.4-4.6A8 8 0 0 1 3 12a9 8.5 0 1 1 17.8 0Z"/>
        <path d="M8 11h.1m3.9 0h.1m3.9 0h.1" strokeLinecap="round" strokeWidth="2.3" stroke="#ff994f"/>
      </svg>
    </button>
    <section ref={windowRef} tabIndex={-1} hidden={!open} id="support-chat" role="dialog" aria-label={t('Tekram support')} className={styles.window}>
      <header className={styles.bar}>
        <strong>{t('Tekram support')}</strong>
        {id && <button onClick={() => setId(null)}>{t('New chat')}</button>}
        <button aria-label={t('Minimize chat')} onClick={minimize}>−</button>
      </header>
      {id ? <Conversation key={id} floatingId={id} minimized={!open} /> :
        <form className={styles.start} onSubmit={e => { e.preventDefault(); start(question) }}>
          <strong>{t('Tekram AI')}</strong>
          <p>{t('Ask about a booking, payment or quick repair.')} {t('Enter # and your booking number to check its status.')}</p>
          <div>{['How do I book?', 'When do I pay?'].map(label =>
            <button key={label} type="button" onClick={() => start(t(label))} disabled={isLoading}>{t(label)}</button>)}</div>
          <div>
            <input aria-label={t('Ask a question')} placeholder={t('Ask a question')} maxLength={1000} value={question}
              onChange={e => setQuestion(e.target.value)} required disabled={isLoading} />
            <button type="submit" disabled={isLoading || !question.trim()}>{t('Send')}</button>
          </div>
          {isLoading && <small role="status">{t('Checking your question…')}</small>}
          {error && <small role="alert">{t(error.status === 429 ? 'Too many messages. Please try again in a minute.' : 'Could not send your message. Please try again.')}</small>}
        </form>}
      <footer>
        <Link onClick={minimize} to={id ? '/profile/messages/' + id : '/profile/messages'}>{t('Messages')}</Link>
        {!id && <Link onClick={minimize} to="/contact">{t('Contact administration')}</Link>}
      </footer>
    </section>
  </aside>
}
