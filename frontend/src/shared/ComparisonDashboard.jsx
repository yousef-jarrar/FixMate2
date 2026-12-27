import AnimatedValue from './AnimatedValue'
import adminOverviewStyles from '../admin/admin-overview.module.css'
import adminStyles from '../admin/admin.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import vendorOverviewStyles from '../vendor/vendor-overview.module.css'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdminLocale } from '../admin/adminLocale'
import useAdminQuery from '../admin/useAdminQuery'
import AdminIconAction from '../admin/shared/AdminIconAction'
import AdminTable from '../admin/shared/AdminTable'
import { adminDate, label } from '../admin/shared/adminDisplay'
import DashboardComparisonChart from './DashboardComparisonChart'
import DashboardRegionMap, { DashboardRegionSelect } from './DashboardRegionMap'
import { areaName, dashboardDate, dashboardMoney, seriesTotal } from './dashboardReport'
import comparisonDashboardStyles from './comparison-dashboard.module.css'

export default function ComparisonDashboard({ endpoint, collectionsLabel, earningsLabel, walletUrl, bookingsUrl, bookingDetailsUrl, metrics, operations, onSessionExpired, compact = false }) {
  const { t, language } = useAdminLocale()
  const locale = language === 'ar' ? 'ar-JO' : 'en-JO'
  const periodLabel = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const number = new Intl.NumberFormat(locale)
  const [days, setDays] = useState(7)
  const [region, setRegion] = useState('all')
  const [metric, setMetric] = useState('earnings')
  const request = useAdminQuery(endpoint + '?days=' + days, onSessionExpired)
  const report = request.data
  const moneyLabel = t(metric === 'earnings' ? earningsLabel : collectionsLabel)
  const series = (metric === 'earnings' ? report?.earnings_daily : report?.daily) ?? {}
  const daily = series[region] ?? {}
  const currentTotal = report ? seriesTotal(daily, report.current_start, days) : 0
  const previousTotal = report ? seriesTotal(daily, report.previous_start, days) : 0
  const columns = [
    ['Booking ID', booking => bookingDetailsUrl ? <Link to={bookingDetailsUrl + '/' + booking.id}>#{booking.id}</Link> : '#' + booking.id],
    ['Service', booking => booking.service_name],
    ['Booking date', booking => <bdi>{adminDate(booking.booking_date)}</bdi>],
    ['Status', booking => <span className={recordsStyles['admin-status']} data-admin-status="" data-status={booking.status}>{t(label(booking.status))}</span>],
  ].map(([heading, cell]) => [t(heading), cell])

  function period(start) {
    return start && periodLabel.formatRange(dashboardDate(start), dashboardDate(start, days - 1))
  }

  const controls = (
    <div className={`${comparisonDashboardStyles['comparison-controls']} ${vendorOverviewStyles['comparison-controls']}`}>
      <label className={recordsStyles['admin-record-field']} data-admin-record-field="">
        {t('Financial measure')}
        <select value={metric} onChange={event => setMetric(event.target.value)}>
          <option value="earnings">{t(earningsLabel)}</option>
          <option value="collections">{t(collectionsLabel)}</option>
        </select>
      </label>
      <label className={recordsStyles['admin-record-field']} data-admin-record-field="">
        {t('Date range')}
        <select value={days} onChange={event => setDays(Number(event.target.value))}>
          {[7, 30, 90].map(value => <option key={value} value={value}>{t('Last {days} days', { days: value })}</option>)}
        </select>
      </label>
      {compact && <DashboardRegionSelect regions={report?.regions ?? {}} series={series} selected={region} onSelect={setRegion} />}
    </div>
  )
  const walletLink = <Link className={`${adminOverviewStyles['comparison-wallet-link']} ${comparisonDashboardStyles['comparison-wallet-link']} ${vendorOverviewStyles['comparison-wallet-link']}`} to={walletUrl}>{t('View wallet transactions')}</Link>

  return (
    <div className={`${adminOverviewStyles['comparison-dashboard']} ${comparisonDashboardStyles['comparison-dashboard']} ${vendorOverviewStyles['comparison-dashboard']}`} aria-busy={request.status === 'loading'}>
      <section className={`${adminStyles['dashboard-panel']} ${comparisonDashboardStyles['comparison-insights']} ${vendorOverviewStyles['comparison-insights']}`} data-dashboard-panel="" aria-labelledby="insights-title">
        <header className={adminStyles['dashboard-panel-heading']} data-dashboard-panel-heading="">
          <div><h2 id="insights-title">{t('Dashboard insights')}</h2><p>{areaName(region, t)} · {t('Jordan time')}</p></div>
          {!compact && controls}
        </header>
        <dl className={`${comparisonDashboardStyles['comparison-metrics']} ${vendorOverviewStyles['comparison-metrics']}`}>
          <div>
            <dt>{moneyLabel}</dt>
            <dd aria-live={compact ? 'polite' : undefined}>{report ? <bdi><AnimatedValue value={currentTotal} format={amount => dashboardMoney(amount, language)} /> {t('JOD')}</bdi> : '–'}</dd>
            <dd>{period(report?.current_start)}</dd>
            {compact && report && <dd className={vendorOverviewStyles['comparison-previous-value']}>
              {t('Previous period')} · <bdi>{dashboardMoney(previousTotal, language)} {t('JOD')}</bdi>
            </dd>}
          </div>
          {!compact && <div><dt>{t('Previous period')}</dt><dd>{report ? <bdi>{dashboardMoney(previousTotal, language)} {t('JOD')}</bdi> : '–'}</dd><dd>{period(report?.previous_start)}</dd></div>}
          {metrics.map(([name, value]) => <div key={name}><dt>{t(name)}</dt><dd><bdi>{value == null ? '–' : <AnimatedValue value={value} format={number.format} />}</bdi></dd></div>)}
        </dl>
        {!compact && walletLink}
      </section>
      {request.status === 'loading' && <p className={`${adminStyles['dashboard-message']} ${comparisonDashboardStyles['comparison-feedback']}`} data-dashboard-message="" role="status">{t('Loading dashboard.')}</p>}
      {(request.status === 'error' || request.status === 'forbidden') && (
        <div className={`${adminStyles['dashboard-message']} ${comparisonDashboardStyles['comparison-feedback']}`} data-dashboard-message=""><p role="alert">{t('The dashboard could not be loaded.')}</p>
          <AdminIconAction icon="retry" label="Try again" onClick={request.retry} /></div>
      )}
      {(compact || report) && <DashboardComparisonChart report={report} daily={daily} days={days}
        title={moneyLabel} area={areaName(region, t)} controls={compact ? controls : null} footer={compact ? walletLink : null} />}
      {report && <>
        <DashboardRegionMap regions={report.regions} series={series} start={report.current_start} days={days}
          selected={region} onSelect={setRegion} total={currentTotal} moneyLabel={moneyLabel} showFilter={!compact} />
        <section className={`${adminStyles['dashboard-panel']} ${comparisonDashboardStyles['comparison-bookings']}`} data-dashboard-panel="" aria-labelledby="comparison-bookings-title">
          <header className={adminStyles['dashboard-panel-heading']} data-dashboard-panel-heading="">
            <h2 id="comparison-bookings-title">{t('Recent bookings')}</h2>
            <Link to={bookingsUrl}>{t('View all bookings')}</Link>
          </header>
          <AdminTable label={t('Recent bookings')} columns={columns} rows={report.recent} emptyMessage={t('No bookings yet.')} />
        </section>
        <section className={`${adminStyles['dashboard-panel']} ${comparisonDashboardStyles['comparison-operations']}`} data-dashboard-panel="" aria-labelledby="comparison-operations-title">
          <header className={adminStyles['dashboard-panel-heading']} data-dashboard-panel-heading=""><h2 id="comparison-operations-title">{t('Needs attention')}</h2></header>
          <ul>
            {operations.map(([name, value, url]) => <li key={name}><Link to={url}><span>{t(name)}</span><strong>{value == null ? '–' : <AnimatedValue value={value} format={number.format} />}</strong></Link></li>)}
          </ul>
        </section>
      </>}
    </div>
  )
}
