import { useState } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'
import { questions } from './siteQuestions'
import styles from './faq.module.css'
import site from './site.module.css'

const topics = [
  ['all', 'overview', 'All'],
  ['book', 'bookings', 'Bookings'],
  ['pay', 'wallet', 'Payments and deposits'],
  ['fast', 'tool', 'Quick repair'],
  ['ai', 'sparkles', 'Smart diagnosis'],
  ['refund', 'refunds', 'Refunds'],
]

function normalize(text) {
  return text.toLowerCase().replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').trim()
}

export default function FaqPage() {
  const { t } = useSiteLanguage()
  const [topic, setTopic] = useState('all')
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [opened, setOpened] = useState(questions[0][1])
  const term = normalize(search)
  const results = questions.filter(([category, question, answer]) =>
    (topic === 'all' || category === topic) && normalize(t(question) + ' ' + t(answer)).includes(term))
  const limited = !term && topic === 'all'
  const visible = limited && !expanded ? results.slice(0, 4) : results

  function filter(category, text) {
    setTopic(category)
    setSearch(text)
    setOpened(undefined)
    setExpanded(false)
  }

  return <section className={[site['site-wrap'], site['site-section'], styles.faq].join(' ')} aria-labelledby="faq-title">
    <div className={styles.banner}>
      <div>
        <h1>{t('How can we help?')}</h1>
        <label className={styles.search}>
          <input type="search" value={search} onChange={event => filter(topic, event.target.value)}
            aria-label={t('Search frequently asked questions')} placeholder={t('Search frequently asked questions')} />
          <AdminIcon name="search" size={22} />
        </label>
      </div>
      <div aria-hidden="true" className={styles.bubbles} />
    </div>
    <div className={styles.topics}>
      {topics.map(([key, icon, label]) => <button type="button" key={key} aria-pressed={key === topic}
        onClick={() => filter(key, search)}><AdminIcon name={icon} size={19} />{t(label)}</button>)}
    </div>
    <div className={styles.grid}>
      <div>
        <h2 id="faq-title">{t('Frequently asked questions')}</h2>
        {visible.map(([, question, answer], index) => {
          const open = opened === undefined ? index === 0 : question === opened
          return <article key={question}>
            <h3><button type="button" aria-expanded={open} aria-controls={'faq-answer-' + index}
              onClick={() => setOpened(open ? null : question)}>{t(question)}<span aria-hidden="true">{open ? '−' : '+'}</span></button></h3>
            <p hidden={!open} id={'faq-answer-' + index}>{t(answer)}</p>
          </article>
        })}
        {!results.length && <p role="status">{t('No matching questions.')} <button type="button" className={styles.more} onClick={() => filter('all', '')}>{t('Show all questions')}</button></p>}
        {limited && results.length > 4 && <button type="button" className={styles.more}
          aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{t(expanded ? 'Show fewer questions' : 'Show all questions')}</button>}
      </div>
      <aside className={styles.support}>
        <div aria-hidden="true" className={styles.headset} />
        <strong>{t('Still need help?')}</strong>
        <Link to="/contact"><AdminIcon name="messages" size={20} />{t('Message support')}</Link>
      </aside>
    </div>
  </section>
}
