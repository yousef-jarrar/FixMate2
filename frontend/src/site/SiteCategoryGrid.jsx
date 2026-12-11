import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import serviceImage from './serviceImages'
import useSiteLanguage from '../shared/useSiteLanguage'
import NearViewportImage from './NearViewportImage'
import catalogStyles from './catalog.module.css'
import homeSectionsStyles from './home-sections.module.css'
import siteStyles from './site.module.css'

export default function SiteCategoryGrid({ categories, filters, nearViewport = false }) {
  const { t } = useSiteLanguage()
  return (
    <div className={`${catalogStyles['site-category-grid']} ${siteStyles['site-category-grid']}`}>
      {categories.map(item => {
        const next = new URLSearchParams(filters)
        next.set('category', item.id)
        next.delete('page')
        const source = item.image_url || serviceImage(item.name)
        return <Link className={`${catalogStyles['site-category']} ${homeSectionsStyles['site-category']} ${siteStyles['site-category']}`} key={item.id} to={'/services?' + next}>
          <span className={`${catalogStyles['site-category-media']} ${siteStyles['site-category-media']}`}>{nearViewport
            ? <NearViewportImage src={source} width={640} height={346} />
            : <img src={source} alt="" loading="lazy" decoding="async" />}</span>
          <span className={`${catalogStyles['site-category-copy']} ${homeSectionsStyles['site-category-copy']} ${siteStyles['site-category-copy']}`}><span dir="auto"><strong>{item.name}</strong>{item.description && <small>{item.description}</small>}
            {item.offer_count !== undefined && <small>{item.offer_count} {t(item.offer_count === 1 ? 'offer' : 'offers')}</small>}</span>
            <i aria-hidden="true"><AdminIcon name="next" size={18} /></i></span>
        </Link>
      })}
    </div>
  )
}
