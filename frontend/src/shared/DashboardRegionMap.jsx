import { useState } from 'react'
import { useAdminLocale } from '../admin/adminLocale'
import map from './jordan-governorates.json'
import { areaName, dashboardMoney, seriesTotal } from './dashboardReport'
import adminOverviewStyles from '../admin/admin-overview.module.css'
import adminStyles from '../admin/admin.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import comparisonDashboardStyles from './comparison-dashboard.module.css'
import vendorOverviewStyles from '../vendor/vendor-overview.module.css'

export function DashboardRegionSelect({ regions, series, selected, onSelect, includeUnassigned = false }) {
  const { t } = useAdminLocale()
  const unassigned = includeUnassigned || (regions.unassigned ?? 0) > 0 || Object.keys(series.unassigned ?? {}).length > 0 || selected === 'unassigned'

  return <label className={recordsStyles['admin-record-field']} data-admin-record-field="">
    {t('Governorate')}
    <select value={selected} onChange={event => onSelect(event.target.value)}>
      <option value="all">{t('All governorates')}</option>
      {Object.entries(map.regions).map(([code, region]) => <option key={code} value={code}>{t(region.name)}</option>)}
      {unassigned && <option value="unassigned">{t('Unassigned')}</option>}
    </select>
  </label>
}

export default function DashboardRegionMap({ regions, series, start, days, selected, onSelect, total, moneyLabel, showFilter = true, collapsible = false }) {
  const { t, language } = useAdminLocale()
  const [preview, setPreview] = useState(null)
  const [expanded, setExpanded] = useState(false)
  const number = new Intl.NumberFormat(language === 'ar' ? 'ar-JO' : 'en-JO')
  const count = selected === 'all' ? Object.values(regions).reduce((sum, value) => sum + value, 0) : regions[selected] ?? 0

  return (
    <section className={`${adminStyles['dashboard-panel']} ${comparisonDashboardStyles['comparison-map']}`} data-dashboard-panel="" aria-labelledby="comparison-map-title">
      <header className={comparisonDashboardStyles['comparison-map-heading']}>
        <h2 id="comparison-map-title">{t('By governorate')}</h2>
        {showFilter && <DashboardRegionSelect regions={regions} series={series} selected={selected} onSelect={onSelect} />}
      </header>
      {collapsible && <button type="button" className={adminOverviewStyles['comparison-map-toggle']} aria-expanded={expanded}
        aria-controls="comparison-map-canvas" onClick={() => setExpanded(value => !value)}>
        {t(expanded ? 'Hide map' : 'Show map')}
      </button>}
      <div className={`${adminOverviewStyles['comparison-map-canvas']} ${comparisonDashboardStyles['comparison-map-canvas']} ${vendorOverviewStyles['comparison-map-canvas']}`} id="comparison-map-canvas"
        data-collapsed={collapsible && !expanded}>
        {preview && <output className={comparisonDashboardStyles.preview}>{preview}</output>}
        <svg viewBox={map.viewBox} role="group" aria-label={t('Governorates of Jordan')}>
          {Object.entries(map.regions).map(([code, region]) => {
            const value = seriesTotal(series[code] ?? {}, start, days)
            const description = `${t(region.name)} · ${number.format(regions[code] ?? 0)} ${t('Scheduled bookings')} · ${dashboardMoney(value, language)} ${t('JOD')}`
            const toggle = () => {
              setPreview(null)
              onSelect(code === selected ? 'all' : code)
            }
            return <path key={code} d={region.path} role="button" tabIndex={0} aria-pressed={code === selected}
              aria-label={description} data-has-data={Boolean(regions[code] || value)}
              onPointerEnter={event => { if (event.pointerType === 'mouse') setPreview(description) }}
              onFocus={() => setPreview(description)} onBlur={() => setPreview(null)}
              onPointerLeave={event => { if (!event.currentTarget.matches(':focus-visible')) setPreview(null) }}
              onClick={toggle} onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  toggle()
                }
              }} />
          })}
        </svg>
      </div>
      <div className={`${comparisonDashboardStyles['comparison-map-summary']} ${vendorOverviewStyles['comparison-map-summary']}`} aria-live="polite">
        <div className={comparisonDashboardStyles['comparison-map-context']}>
          <span>{areaName(selected, t)}</span>
          <span>{number.format(count)} {t('Scheduled bookings')}</span>
        </div>
        <strong>{moneyLabel} <bdi>{dashboardMoney(total, language)} {t("JOD")}</bdi></strong>
      </div>
      {regions.unassigned > 0 && <small>{number.format(regions.unassigned)} {t('bookings without a mapped governorate')}</small>}
      <small>{t('Map')}: <a href="https://www.amcharts.com/svg-maps/jordan/">amCharts</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small>
    </section>
  )
}
