import siteStyles from './site.module.css'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'
import NearViewportImage from './NearViewportImage'
import serviceImage from './serviceImages'
import house from './maintenance-house.svg'
import homeMaintenanceHouseStyles from './home-maintenance-house.module.css'

const spots = [
  { name: 'Kitchen sink', category: /plumb|سباك|صيانة المياه/i, coordinates: [22, 44] },
  { name: 'Air conditioner', category: /air conditioning|cooling|تكييف/i, coordinates: [49, 37] },
  { name: 'Electrical panel', category: /electrical|كهرب/i, coordinates: [70, 42] },
  { name: 'Washing machine', category: /appliance|الأجهزة/i, coordinates: [22, 78] },
  { name: 'Cleaning tools', category: /cleaning|تنظيف/i, coordinates: [49, 76] },
  { name: 'Wooden cabinet', category: /carpentry|نجار|الأثاث/i, coordinates: [77, 77] },
]

export default function HomeMaintenanceHouse({ categories }) {
  const { t } = useSiteLanguage()
  const [selectedId, setSelectedId] = useState(null)
  const availableSpots = spots.map(spot => ({
    ...spot,
    item: categories.find(category => spot.category.test(category.name)),
  })).filter(spot => spot.item)
  const selected = categories.find(category => category.id === selectedId) ?? availableSpots[0]?.item ?? categories[0]

  return <div className={homeMaintenanceHouseStyles['home-maintenance-house']}>
    <div className={homeMaintenanceHouseStyles['home-maintenance-picker']}>
      {availableSpots.length > 0 && <>
        <p id="home-maintenance-instruction">{t('Tap a spot in the house to see its services.')}</p>
        <div className={homeMaintenanceHouseStyles['home-maintenance-map']} role="group" aria-labelledby="home-maintenance-instruction">
          <img src={house} width={720} height={480} loading="lazy" decoding="async" alt="" />
          {availableSpots.map(({ name, item, coordinates: [x, y] }) => <button
            key={name} type="button" className={homeMaintenanceHouseStyles['home-maintenance-pin']} style={{ left: x + '%', top: y + '%' }}
            aria-label={t(name) + ' · ' + item.name} title={t(name)} aria-pressed={selected.id === item.id}
            onClick={() => setSelectedId(item.id)}>
            <AdminIcon name="plus" size={18} />
          </button>)}
        </div>
      </>}
      <div className={homeMaintenanceHouseStyles['home-maintenance-choices']} role="group" aria-label={t('Choose the type of maintenance')}>
        {categories.map(category => <button key={category.id} type="button"
          aria-pressed={selected.id === category.id} onClick={() => setSelectedId(category.id)}>
          {category.name}
        </button>)}
      </div>
    </div>

    <div className={homeMaintenanceHouseStyles['home-maintenance-preview']} aria-live="polite">
      <article key={selected.id} className={homeMaintenanceHouseStyles['home-maintenance-card']}>
        <NearViewportImage src={selected.image_url || serviceImage(selected.name)} width={640} height={346} />
        <div className={homeMaintenanceHouseStyles['home-maintenance-copy']}>
          <div>
            <h3><bdi>{selected.name}</bdi></h3>
            {selected.description && <p><bdi>{selected.description}</bdi></p>}
          </div>
          <Link className={siteStyles['site-button']} data-site-button="" to={'/services?category=' + selected.id}>
            {t('View services')} <AdminIcon name="next" size={18} />
          </Link>
        </div>
      </article>
    </div>
  </div>
}
