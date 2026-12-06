import { useAdminLocale } from '../admin/adminLocale'
import map from './jordan-governorates.json'
import { areaName, dashboardMoney, seriesTotal } from './dashboardReport'

export default function DashboardRegionMap({ regions, series, start, days, selected, onSelect, total, moneyLabel }) {
  const { t, language } = useAdminLocale()
  const number = new Intl.NumberFormat(language === 'ar' ? 'ar-JO' : 'en-JO')
  const count = selected === 'all' ? Object.values(regions).reduce((sum, value) => sum + value, 0) : regions[selected] ?? 0
  const unassigned = (regions.unassigned ?? 0) > 0 || Object.keys(series.unassigned ?? {}).length > 0 || selected === 'unassigned'

  return (
    <section className="dashboard-panel comparison-map" aria-labelledby="comparison-map-title">
      <header className="comparison-map-heading">
        <h2 id="comparison-map-title">{t('By governorate')}</h2>
        <label className="admin-record-field">
          {t('Governorate')}
          <select value={selected} onChange={event => onSelect(event.target.value)}>
            <option value="all">{t('All governorates')}</option>
            {Object.entries(map.regions).map(([code, region]) => <option key={code} value={code}>{t(region.name)}</option>)}
            {unassigned && <option value="unassigned">{t('Unassigned')}</option>}
          </select>
        </label>
      </header>
      <div className="comparison-map-canvas">
        <svg viewBox={map.viewBox} role="group" aria-label={t('Governorates of Jordan')}>
          {Object.entries(map.regions).map(([code, region]) => {
            const value = seriesTotal(series[code] ?? {}, start, days)
            const description = `${t(region.name)} · ${number.format(regions[code] ?? 0)} ${t('Scheduled bookings')} · ${dashboardMoney(value, language)} ${t('JOD')}`
            return <path key={code} d={region.path} role="button" tabIndex={0} aria-pressed={code === selected}
              aria-label={description} data-has-data={Boolean(regions[code] || value)}
              onClick={() => onSelect(code)} onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onSelect(code)
                }
              }}><title>{description}</title></path>
          })}
        </svg>
      </div>
      <div className="comparison-map-summary" aria-live="polite">
        <div className="comparison-map-context">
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
