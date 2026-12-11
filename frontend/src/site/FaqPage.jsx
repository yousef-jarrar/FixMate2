import useSiteLanguage from '../shared/useSiteLanguage'
import { Link } from 'react-router-dom'

import { questions } from './siteQuestions'
import homeSectionsStyles from './home-sections.module.css'
import siteStyles from './site.module.css'

export default function FaqPage() {
  const { t } = useSiteLanguage()
  return (
    <section className={`${siteStyles['site-wrap']} ${siteStyles['site-section']} ${siteStyles['site-narrow']}`}>
      <header className={siteStyles['site-page-heading']}><h1>{t('Frequently asked questions')}</h1></header>
      <div className={`${homeSectionsStyles['site-faq']} ${siteStyles['site-faq']}`}>
        {questions.map(([question, answer]) => <details key={question}><summary>{t(question)}</summary><p>{t(answer)}</p></details>)}
      </div>
      <div className={siteStyles['site-actions']}><Link className={siteStyles['site-button']} data-site-button="" to="/contact">{t('Contact support')}</Link></div>
    </section>
  )
}
