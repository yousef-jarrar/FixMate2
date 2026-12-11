import { useAdminLocale } from '../admin/adminLocale'
import { dashboardDate, dashboardMoney, seriesTotal } from './dashboardReport'
import adminOverviewStyles from '../admin/admin-overview.module.css'
import adminStyles from '../admin/admin.module.css'
import comparisonDashboardStyles from './comparison-dashboard.module.css'
import vendorOverviewStyles from '../vendor/vendor-overview.module.css'

export default function DashboardComparisonChart({ report, daily, days, title, area, controls, footer }) {
  const { t, language } = useAdminLocale()
  const dateLabel = new Intl.DateTimeFormat(language === 'ar' ? 'ar-JO' : 'en-JO', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const money = cents => dashboardMoney(cents, language) + ' ' + t('JOD')
  const step = days === 7 ? 1 : days === 30 ? 2 : 5
  const points = report ? Array.from({ length: Math.ceil(days / step) }, (_, index) => {
    const offset = index * step
    const length = Math.min(step, days - offset)
    const date = dashboardDate(report.current_start, offset)
    return {
      label: dateLabel.format(date),
      current: seriesTotal(daily, date.toISOString().slice(0, 10), length),
      previous: seriesTotal(daily, dashboardDate(report.previous_start, offset).toISOString().slice(0, 10), length),
    }
  }) : []
  const ceiling = Math.max(1000, Math.ceil(Math.max(...points.flatMap(point => [point.current, point.previous])) / 1000) * 1000)

  return (
    <section className={`${adminStyles['dashboard-panel']} ${comparisonDashboardStyles['comparison-chart']} ${vendorOverviewStyles['comparison-chart']}`} data-dashboard-panel="" aria-labelledby="comparison-chart-title">
      <header className={adminStyles['dashboard-panel-heading']} data-dashboard-panel-heading="">
        <div><h2 id="comparison-chart-title">{title}</h2><p>{area}</p></div>
        {report && <div className={comparisonDashboardStyles['comparison-legend']}>
          <span>{t('Current period')}</span><span>{t('Previous period')}</span>
        </div>}
      </header>
      {controls && <div className={vendorOverviewStyles['comparison-chart-options']}>{controls}</div>}
      {report && <div className={`${adminOverviewStyles['comparison-plot']} ${comparisonDashboardStyles['comparison-plot']} ${vendorOverviewStyles['comparison-plot']}`}>
        <div className={comparisonDashboardStyles['comparison-axis']} aria-hidden="true">
          {[1, .75, .5, .25, 0].map(ratio => <span key={ratio}><bdi>{money(ceiling * ratio)}</bdi></span>)}
        </div>
        <ul className={comparisonDashboardStyles['comparison-bars']} aria-label={title}>
          {points.map(point => (
            <li key={point.label} tabIndex={0}
              aria-label={point.label + ' · ' + t('Current period') + ' ' + money(point.current) + ' · ' + t('Previous period') + ' ' + money(point.previous)}>
              <div className={`${comparisonDashboardStyles['comparison-bar-track']} ${vendorOverviewStyles['comparison-bar-track']}`} aria-hidden="true">
                <span style={{ '--bar-size': point.previous / ceiling * 100 + '%' }} />
                <span style={{ '--bar-size': point.current / ceiling * 100 + '%' }} />
                <div className={comparisonDashboardStyles['comparison-tooltip']}><bdi>{money(point.current)} / {money(point.previous)}</bdi></div>
              </div>
              <span className={comparisonDashboardStyles['comparison-bar-label']}>{point.label}</span>
            </li>
          ))}
        </ul>
      </div>}
      {footer}
    </section>
  )
}
