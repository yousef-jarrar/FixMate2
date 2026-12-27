import { Link } from 'react-router-dom'
import useSiteLanguage from '../shared/useSiteLanguage'
import serviceImage from './serviceImages'
import styles from './catalog.module.css'

const symbols = [
  [/سباك|plumb/i, 'M12 2C10 7 4 11 4 15a8 8 0 0 0 16 0c0-4-6-8-8-13ZM8 15q0 3 3 4'],
  [/كهرب|electr/i, 'M14 2 3 14h8l-1 8 11-13h-8Z'],
  [/نجار|carpent/i, 'm3 19 10-10 2 2L5 22Z M9 6l4-4 9 9-4 4Z'],
  [/تكييف|cooling|conditioning|heating/i, 'M12 1v22M3 6l18 12M3 18 21 6M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-2-1-4m12 16-1-4 4-2M3 14l4 2-1 4M18 4l-1 4 4 2'],
  [/أجهزة|appliance/i, 'M4 2h16v20H4ZM4 7h16M7 4.5h1M17 14a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z'],
  [/تنظيف|clean/i, 'M10 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM19 2v5m-2.5-2.5h5M19 16v5m-2.5-2.5h5'],
  [/دهان|paint/i, 'M3 3h15v6H3ZM18 6h3v7H11v3m-2 0h4v6H9Z'],
  [/أقفال|lock/i, 'M4 10h16v11H4ZM7 10V7a5 5 0 0 1 10 0v3M12 14v3'],
  [/حداد|metal|weld|iron/i, 'M3 6h18l-2 14-7 2-7-2ZM6 10h12v5H6ZM12 1v2M3 1l2 2m16-2-2 2'],
]

function CardIcon({ path }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} />
  </svg>
}

function serviceCount(count, language) {
  if (language !== 'ar') return count === 1 ? '1 service' : count + ' services'
  if (!count) return 'لا توجد خدمات متاحة'
  if (count === 1) return 'خدمة واحدة'
  if (count === 2) return 'خدمتان'
  return count.toLocaleString('ar-JO') + (count % 100 >= 3 && count % 100 <= 10 ? ' خدمات' : ' خدمة')
}

export function SiteCategoryCard({ item, filters, featured = false }) {
  const { language, t } = useSiteLanguage()
  const next = new URLSearchParams(filters)
  next.set('category', item.id)
  next.delete('page')
  const symbol = symbols.find(([pattern]) => pattern.test(item.name))?.[1] ?? 'M3 11l9-8 9 8M5 10v11h14V10M10 21v-7h4v7'
  return <Link className={styles['site-category']} to={'/services?' + next}>
    <span className={styles['site-category-media']}>
      <img src={item.image_url || serviceImage(item.name)} alt="" loading={featured ? "lazy" : "eager"} />
    </span>
    <span className={styles.categorySymbol}><CardIcon path={symbol} /></span>
    <span className={styles['site-category-copy']}>
      <span>
        <strong dir="auto">{item.name}</strong>
        <small>{serviceCount(item.service_count, language)}{featured && <> · {t('View services')}</>}</small>
      </span>
      <i><CardIcon path="M4 12h16m-7-7 7 7-7 7" /></i>
    </span>
    {item.description && <span className={styles.categoryDescription}>{item.description}</span>}
  </Link>
}

export default function SiteCategoryGrid({ categories, filters }) {
  return (
    <div className={styles['site-category-grid']}>
      {categories.map(item => <SiteCategoryCard key={item.id} item={item} filters={filters} />)}
    </div>
  )
}
