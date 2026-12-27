import AnimatedValue from '../shared/AnimatedValue'
import adminOverviewStyles from './admin-overview.module.css'
import adminStyles from './admin.module.css'
import recordsStyles from './shared/records.module.css'
import layout from '../vendor/vendor-home.module.css'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from './shared/AdminIcon'
import AdminIconAction from './shared/AdminIconAction'
import { useAdminLocale } from './adminLocale'
import useAdminQuery from './useAdminQuery'
import { Earnings, Distribution, Trend } from '../shared/PerformanceCharts'
import CardSkeleton from '../shared/CardSkeleton'
import DashboardRegionMap, { DashboardRegionSelect } from '../shared/DashboardRegionMap'
import { areaName, dashboardDate, dashboardMoney, seriesTotal, totals } from '../shared/dashboardReport'

export default function AdminPerformance({ onSessionExpired, activity }) {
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
  const ar = language === 'ar'
  const prior = report?.previous_operations?.[region]
  const duration = seconds => seconds == null ? '—' : number.format(seconds < 60 ? seconds : seconds / 60) + ' ' + t(seconds < 60 ? 'sec' : 'min')
  const share = value => value == null ? '—' : percent.format(value)
  const link = metric === 'commission' ? '/admin/admin-wallet' : '/admin/payments'
  const requests = stats?.requests ?? {}
  const breakdown = [
    ['accepted', ar ? 'مقبول' : 'Accepted'],
    ['open', ar ? 'بانتظار فني' : 'Open'],
    ['expired', ar ? 'انتهت المهلة' : 'Expired'],
    ['declined', ar ? 'مرفوض' : 'Declined'],
    ['cancelled', ar ? 'ملغى' : 'Cancelled'],
  ]
  const tiles = [
    [moneyLabel, current, previous, money, 'wallet', link],
    [t('Completed bookings'), stats?.completed_bookings ?? 0, prior?.completed_bookings ?? 0, number.format, 'bookings', '/admin/bookings?status=completed'],
    [ar ? 'متوسط وقت قبول الإصلاح السريع' : 'Quick repair acceptance time', stats?.average_acceptance_seconds, prior?.average_acceptance_seconds, duration, 'tool', '#rapid-summary'],
    [ar ? 'نسبة انتهاء مهلة الإصلاح السريع' : 'Quick repair expiry rate', stats?.expired_share, prior?.expired_share, share, 'applications', '#rapid-summary'],
  ]

  function period(start) {
    return date.formatRange(dashboardDate(start), dashboardDate(start, days - 1))
  }

  return <section className={[adminOverviewStyles['admin-performance'], layout.home].join(' ')} aria-labelledby="admin-performance-title">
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
    {request.status === 'loading' && <CardSkeleton label={t('Loading dashboard.')} count={4} />}
    {['error', 'forbidden'].includes(request.status) && <div role="alert">
      {t('The dashboard could not be loaded.')}
      <AdminIconAction icon="retry" label="Try again" showLabel onClick={request.retry} />
    </div>}
    {report && <>
      <div className={layout.metrics}>
        {tiles.map(([title, value, before, format, icon, url]) => <Link key={icon} to={url} reloadDocument={url.startsWith("#")}>
          <span><AdminIcon name={icon} size={18} />{title}</span>
          <strong>{value == null ? '—' : format === share ? share(value) : <AnimatedValue value={value} format={format} />}</strong>
          {icon === 'wallet' && <Trend values={totals(daily, report.current_start, days)} />}
          <small>{t('Previous period')} · <bdi>{format(before)}</bdi></small>
        </Link>)}
      </div>
      {metric === 'commission' && report.commission_daily && <dl className={adminOverviewStyles.commissions}>
        {[
          ['regular', ar ? 'عمولة الحجز العادي' : 'Regular bookings'],
          ['rapid_service', ar ? 'عمولة الخدمة السريعة' : 'Quick repair services'],
          ['rapid_fee', ar ? 'حصة المنصة من رسوم السرعة' : 'Platform share of rush fees'],
        ].map(([key, title]) => <div key={key}><dt>{title}</dt>
          <dd>{money(seriesTotal(report.commission_daily[key]?.[region] ?? {}, report.current_start, days))}</dd></div>)}
      </dl>}
      <section id="rapid-summary" tabIndex={-1} className={adminOverviewStyles.rapid} aria-labelledby="rapid-title">
        <h2 id="rapid-title"><AdminIcon name="tool" />{t('Quick repair requests')}</h2>
        <dl>{breakdown.map(([key, title]) => <div key={key}><dt>{title}</dt><dd>{number.format(requests[key] ?? 0)}</dd></div>)}</dl>
        <small>{ar ? 'نسبة انتهاء المهلة محسوبة من الطلبات المقبولة والمنتهية فقط.' : 'The expiry rate uses accepted and expired requests only.'}</small>
      </section>
      <div className={layout.charts}>
        <Earnings key={days + region + metric} current={totals(daily, report.current_start, days)}
          previous={totals(daily, report.previous_start, days)} start={report.current_start} days={days}
          title={moneyLabel} link={link} linkLabel={metric === 'commission' ? 'Wallet' : 'Payments'}>
          <footer className={adminOverviewStyles['admin-performance-periods']}>
            <dl>{[[report.current_start, current], [report.previous_start, previous]].map(([start, value]) =>
              <div key={start}><dt>{period(start)}</dt><dd><bdi>{money(value)}</bdi></dd></div>)}</dl>
          </footer>
        </Earnings>
        <Distribution counts={report.distribution?.[region] ?? {}} link="/admin/bookings" />
      </div>
    </>}
    <div className={layout.bottom}>
      {activity}
      {report && <DashboardRegionMap regions={report.regions} series={series} start={report.current_start} days={days}
        selected={region} onSelect={setRegion} total={current} moneyLabel={moneyLabel} showFilter={false} />}
    </div>
  </section>
}
