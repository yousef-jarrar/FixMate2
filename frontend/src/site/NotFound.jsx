import { Link } from 'react-router-dom'
import useSiteLanguage from '../shared/useSiteLanguage'
import styles from '../shared/experience.module.css'

export default function NotFound() {
  const { language } = useSiteLanguage()
  const ar = language === 'ar'
  return <section className={styles.lost} dir={ar ? 'rtl' : 'ltr'}>
    <div aria-hidden="true" dir="ltr">4<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
      <path d="M6 46 50 8l44 38M16 41v47h68V41" />
      <path stroke="#ff923f" d="M31 88 49 63a15 15 0 0 1 13-25l-9 10 8 8 10-9a15 15 0 0 1-14 20L44 88" />
    </svg>4</div>
    <h1>{ar ? 'ما لقينا هالصفحة' : 'Page not found'}</h1>
    <p>{ar ? 'تأكّد من الرابط أو اختار خدمة الصيانة اللي بتحتاجها.' : 'Check the link or browse our home maintenance services.'}</p>
    <nav><Link to="/">{ar ? 'الرجوع للرئيسية' : 'Back home'}</Link>
      <Link to="/services">{ar ? 'تصفّح الخدمات' : 'Browse services'}</Link></nav>
  </section>
}
