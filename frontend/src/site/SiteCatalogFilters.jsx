import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'
import catalogStyles from './catalog.module.css'
import siteStyles from './site.module.css'
import techniciansStyles from './technicians.module.css'

const sortOptions = [
  ['latest', 'Newest'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['rating', 'Highest rating'],
]

export default function SiteCatalogFilters({ categories, locations, filters, basePath, onApply, optionsReady }) {
  const { t } = useSiteLanguage()
  const form = useRef(null)
  const timer = useRef(null)
  const lastApplied = useRef(null)
  const panelId = useId()
  const priceTitleId = useId()
  const priceErrorId = useId()
  const [expanded, setExpanded] = useState(false)
  const [invalidRange, setInvalidRange] = useState(false)
  const values = new URLSearchParams(filters)
  values.delete('page')
  const applied = values.toString()

  useEffect(() => {
    if (lastApplied.current !== applied) {
      const params = new URLSearchParams(applied)
      for (const field of form.current.elements) {
        if (field.name) field.value = params.get(field.name) ?? ''
      }
    }
    lastApplied.current = null
    return () => clearTimeout(timer.current)
  }, [applied])

  useEffect(() => {
    if (!optionsReady) return
    const params = new URLSearchParams(applied)
    for (const field of form.current.querySelectorAll('select')) {
      field.value = params.get(field.name) ?? ''
    }
  }, [applied, optionsReady])

  function applyFilters() {
    clearTimeout(timer.current)
    if (!form.current) return
    if (!form.current.checkValidity()) {
      setExpanded(true)
      return
    }
    const data = new FormData(form.current)
    const min = data.get('min_price')
    const max = data.get('max_price')
    const inverted = min !== '' && max !== '' && Number(min) > Number(max)
    setInvalidRange(inverted)
    if (inverted) {
      setExpanded(true)
      return
    }
    const next = new URLSearchParams()
    for (const [name, value] of data) {
      if (value.trim()) next.set(name, value.trim())
    }
    if (!optionsReady) {
      for (const name of ['category', 'location']) {
        if (values.has(name)) next.set(name, values.get(name))
      }
    }
    const target = next.toString()
    if (target !== applied) {
      lastApplied.current = target
      onApply(next, { replace: true })
    }
  }

  function change(event) {
    clearTimeout(timer.current)
    setInvalidRange(false)
    if (event.target.tagName === 'SELECT') applyFilters()
    else timer.current = setTimeout(applyFilters, 350)
  }

  return <div className={`${catalogStyles['site-catalog-filters']} ${siteStyles['site-catalog-filters']}`}>
      <form ref={form} role="search" aria-label={t('Service filters')} onChange={change} onSubmit={event => { event.preventDefault(); applyFilters() }}>
        <div className={catalogStyles['catalog-filter-bar']}>
        <label className={catalogStyles['catalog-filter-search']}>{t('Service or technician')}
          <span>
            <AdminIcon name="search" size={19} />
            <input name="search" type="search" maxLength={100} defaultValue={values.get('search') ?? ''} placeholder={t('Enter a search term')} />
          </span>
        </label>
        <button className={catalogStyles['catalog-filter-toggle']} type="button" aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpanded(value => !value)}>
          <AdminIcon name="filter" size={18} />{t('Service filters')} {values.size > 0 && <bdi className={catalogStyles['catalog-filter-count']}>{values.size}</bdi>}
          <AdminIcon name={expanded ? 'close' : 'more'} size={17} />
        </button>
        {values.size > 0 && <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']} ${catalogStyles['catalog-clear-filters']}`} to={basePath} onClick={() => setInvalidRange(false)}>{t('Clear filters')}</Link>}
        </div>
        <div className={catalogStyles['catalog-filter-panel']} id={panelId} hidden={!expanded}>
        <label>{t('Category')}
          <select name="category" defaultValue={values.get('category') ?? ''} disabled={!optionsReady}>
            <option value="">{t('All categories')}</option>
            {categories.map(category => <option value={category.id} key={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label>{t('Location')}
          <select name="location" defaultValue={values.get('location') ?? ''} disabled={!optionsReady}>
            <option value="">{t('All locations')}</option>
            {Object.entries(locations).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <div className={catalogStyles['catalog-filter-price']} role="group" aria-labelledby={priceTitleId}>
          <span id={priceTitleId}>{t('Price range (JOD)')}</span>
          <div className={catalogStyles['catalog-price-inputs']}>
            <label className={catalogStyles['catalog-price-field']}><span>{t('From')}</span><input name="min_price" type="number" min="0" step=".01" max="99999999.99" aria-invalid={invalidRange || undefined} aria-describedby={invalidRange ? priceErrorId : undefined} defaultValue={values.get('min_price') ?? ''} /></label>
            <label className={catalogStyles['catalog-price-field']}><span>{t('To')}</span><input name="max_price" type="number" min="0" step=".01" max="99999999.99" aria-invalid={invalidRange || undefined} aria-describedby={invalidRange ? priceErrorId : undefined} defaultValue={values.get('max_price') ?? ''} /></label>
          </div>
        </div>
        <label>{t('Minimum rating')}
          <select name="min_rating" defaultValue={values.get('min_rating') ?? ''}>
            <option value="">{t('All ratings')}</option>
            {[5, 4, 3, 2, 1].map(rating => <option key={rating} value={rating}>{rating} / 5 {t('or higher')}</option>)}
          </select>
        </label>
        <label>{t('Sort by')}
          <select name="sort" defaultValue={values.get('sort') ?? ''}>
            <option value="">{t('Default order')}</option>
            {sortOptions.map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
          </select>
        </label>
        {invalidRange && <p className={catalogStyles['catalog-price-error']} id={priceErrorId} role="alert">{t('The maximum price must be at least the minimum price.')}</p>}
        </div>
      </form>
  </div>
}
