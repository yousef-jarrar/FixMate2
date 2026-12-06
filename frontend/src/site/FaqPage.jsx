import useSiteLanguage from '../shared/useSiteLanguage'
import { Link } from 'react-router-dom'

import { questions } from './siteQuestions'

export default function FaqPage() {
  const { t } = useSiteLanguage()
  return (
    <section className="site-wrap site-section site-narrow">
      <header className="site-page-heading"><h1>{t('Frequently asked questions')}</h1></header>
      <div className="site-faq">
        {questions.map(([question, answer]) => <details key={question}><summary>{t(question)}</summary><p>{t(answer)}</p></details>)}
      </div>
      <div className="site-actions"><Link className="site-button" to="/contact">{t('Contact support')}</Link></div>
    </section>
  )
}
