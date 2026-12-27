import AnimatedValue from '../shared/AnimatedValue'
import adminOverviewStyles from './admin-overview.module.css'
import adminStyles from './admin.module.css'
import recordsStyles from './shared/records.module.css'
import vendorOverviewStyles from '../vendor/vendor-overview.module.css'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from './shared/AdminIcon'
import AdminIconAction from './shared/AdminIconAction'
import { useAdminLocale } from './adminLocale'
import useAdminQuery from './useAdminQuery'
import DashboardComparisonChart from '../shared/DashboardComparisonChart'
import DashboardRegionMap, { DashboardRegionSelect } from '../shared/DashboardRegionMap'
import { areaName, dashboardDate, dashboardMoney, seriesTotal } from '../shared/dashboardReport'
import comparisonDashboardStyles from '../shared/comparison-dashboard.module.css'

export default function AdminPerformance({ onSessionExpired }) {
  const { t, language } = useAdminLocale()
  const [days, setDays] = useState(7)
  const [region, setRegion] = useState('all')
  const [metric, setMetric] = useState('commission')
  const request = useAdminQuery('/api/admin/dashboard/comparison?days=' + days, onSessionExpired)
  const report = request.data
  const choices = report ?? request.latestData
  const series = (metric === 'commission' ? report?.earnings_daily : report?.daily) ?? {}
  const daily = series[region] ?? {}
  const current = report ? seriesTotal(daily, report.current_start, days) : null
  const previous = report ? seriesTotal(daily, report.previous_start, days) : null
  const moneyLabel = t(metric === 'commission' ? 'Platform commission' : 'Payments collected')
  const governorate = areaName(region, t)
  const locale = language + '-JO'
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 })
  const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const money = cents => cents == null ? '—' : dashboardMoney(cents, language) + ' ' + t('JOD')
  const stats = report?.operations?.[region]
  const seconds = stats?.average_acceptance_seconds
  const acceptance = seconds == null ? '—' : number.format(seconds < 60 ? seconds : seconds / 60) + ' ' + t(seconds < 60 ? 'sec' : 'min')
  const tiles = [
    ['Completed bookings', report ? <AnimatedValue value={stats?.completed_bookings ?? 0} format={number.format} /> : '—', 'bookings'],
    ['Platform commission', money(report ? seriesTotal(report.earnings_daily[region] ?? {}, report.current_start, days) : null), 'wallet'],
    ['Average quick repair acceptance time', acceptance, 'applications'],
    ['Quick repairs that expired without acceptance', stats?.expired_share == null ? '—' : percent.format(stats.expired_share), 'tool'],
  ]

  function period(start) {
    return date.formatRange(dashboardDate(start), dashboardDate(start, days - 1))
  }

  return <section className={adminOverviewStyles['admin-performance']} aria-labelledby="admin-performance-title">
    <div className={`${adminStyles['dashboard-panel']} ${adminOverviewStyles['admin-performance-controls']}`} data-dashboard-panel="">
      <header>
        <h2 id="admin-performance-title">{t('Dashboard insights')}</h2>
        <p>{governorate} · {t('Jordan time')}</p>
      </header>
      <div className={adminOverviewStyles['admin-performance-filters']}>
        <label className={recordsStyles['admin-record-field']} data-admin-record-field="">{t('Date range')}
          <select value={days} onChange={event => setDays(Number(event.target.value))}>
            {[7, 30, 90].map(value => <option key={value} value={value}>{t('Last {days} days', { days: value })}</option>)}
          </select>
        </label>
        <DashboardRegionSelect regions={choices?.regions ?? {}} series={choices?.earnings_daily ?? {}}
          includeUnassigned={Boolean(choices?.operations?.unassigned || choices?.daily.unassigned)}
          selected={region} onSelect={setRegion} />
        <label className={recordsStyles['admin-record-field']} data-admin-record-field="">{t('Financial measure')}
          <select value={metric} onChange={event => setMetric(event.target.value)}>
            <option value="commission">{t('Platform commission')}</option>
            <option value="collections">{t('Payments collected')}</option>
          </select>
        </label>
      </div>
    </div>
    <dl className={adminOverviewStyles['admin-performance-metrics']} aria-busy={request.status === 'loading'}>
      {tiles.map(([label, value, icon]) => <div key={label}>
        <dt><AdminIcon name={icon} size={18} /><span>{t(label)}</span></dt>
        <dd><bdi>{value}</bdi></dd>
      </div>)}
    </dl>
    {request.status === 'loading' && <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="status">{t('Loading dashboard.')}</p>}
    {(request.status === 'error' || request.status === 'forbidden') && <div className={adminStyles['dashboard-message']} data-dashboard-message="">
      <p role="alert">{t('The dashboard could not be loaded.')}</p>
      <AdminIconAction icon="retry" label="Try again" onClick={request.retry} />
    </div>}
    {report && <div className={`${adminOverviewStyles['comparison-dashboard']} ${comparisonDashboardStyles['comparison-dashboard']} ${vendorOverviewStyles['comparison-dashboard']} ${adminOverviewStyles['admin-performance-charts']}`}>
      <DashboardComparisonChart report={report} daily={daily} days={days} title={moneyLabel} area={governorate}
        footer={<footer className={adminOverviewStyles['admin-performance-periods']}>
          <dl>
            <div><dt>{t('Current period')}</dt><dd><bdi><AnimatedValue value={current} format={money} /></bdi></dd><dd>{period(report.current_start)}</dd></div>
            <div><dt>{t('Previous period')}</dt><dd><bdi>{money(previous)}</bdi></dd><dd>{period(report.previous_start)}</dd></div>
          </dl>
          <Link className={`${adminOverviewStyles['comparison-wallet-link']} ${comparisonDashboardStyles['comparison-wallet-link']} ${vendorOverviewStyles['comparison-wallet-link']}`} to="/admin/admin-wallet">{t('View wallet transactions')}</Link>
        </footer>} />
      <DashboardRegionMap regions={report.regions} series={series} start={report.current_start} days={days}
        selected={region} onSelect={setRegion} total={current} moneyLabel={moneyLabel} showFilter={false} collapsible />
    </div>}
  </section>
}
