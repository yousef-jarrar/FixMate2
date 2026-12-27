import { label } from '../admin/shared/adminDisplay'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import useAuth from '../useAuth'
import useAdminQuery from '../admin/useAdminQuery'
import { useAdminLocale } from '../admin/adminLocale'
import { Earnings, Distribution, Trend } from '../shared/PerformanceCharts'
import AdminIcon from '../admin/shared/AdminIcon'
import DashboardRegionMap, { DashboardRegionSelect } from '../shared/DashboardRegionMap'
import { dashboardMoney, seriesTotal, totals } from '../shared/dashboardReport'
import AnimatedValue from '../shared/AnimatedValue'
import CardSkeleton from '../shared/CardSkeleton'
import styles from './vendor-home.module.css'

export default function VendorPerformance({ user, children, schedule }) {
  const { t, language } = useAdminLocale()
  const { expireSession } = useAuth()
  const [days,setDays] = useState(7)
  const [region,setRegion] = useState('all')
  const [credits,setCredits] = useState(false)
  const request = useAdminQuery('/api/vendor/dashboard/comparison?days='+days,expireSession)
  const report = request.data
  const series = (credits ? report?.daily : report?.earnings_daily) ?? {}
  const title = t(credits?'Wallet credits':'Net earnings from services')
  const daily = series[region] ?? {}
  const stats = report?.performance?.[region] ?? {}
  const ar = language === 'ar'
  const money = value => dashboardMoney(value,language)+' '+t('JOD')
  const number = new Intl.NumberFormat(language+'-JO',{maximumFractionDigits:1})
  const cards = [
    [title,'wallet',daily,'/vendor/wallet',money],
    [ar?'الحجوزات المكتملة':'Completed bookings','bookings',stats.completed,'/vendor/bookings?view=past&status=completed',number.format],
    [t('Quick repair requests'),'tool',stats.rapid,'/vendor/dispatch',number.format],
    [ar?'متوسط التقييم':'Average rating','star',stats.stars,'/technicians/'+user.id,number.format],
  ]
  const current = report && totals(daily,report.current_start,days)
  const previous = report && totals(daily,report.previous_start,days)
  return <>
    <div className={styles.filters}>
      <label>{t('Financial measure')}<select value={Number(credits)} onChange={e=>setCredits(e.target.value==='1')}><option value="0">{t('Net earnings from services')}</option><option value="1">{t('Wallet credits')}</option></select></label>
      <label>{t('Date range')}<select value={days} onChange={e=>setDays(Number(e.target.value))}>{[7,30,90].map(n=><option key={n} value={n}>{t('Last {days} days',{days:n})}</option>)}</select></label>
      <DashboardRegionSelect selected={region} regions={report?.regions ?? {}} series={series} onSelect={setRegion} includeUnassigned={!!report?.performance?.unassigned} />
    </div>
    {report ? <div className={styles.metrics}>
      {cards.map(([name,icon,values={},url,format])=>{
        const rating = icon==='star'
        function value(start) {
          const sum = seriesTotal(values,start,days)
          if (!rating) return sum
          const count = seriesTotal(stats.reviews ?? {},start,days)
          return count ? Math.round(10*sum/count)/10 : null
        }
        const now = value(report.current_start)
        const before = value(report.previous_start)
        const dailyTotals = totals(values,report.current_start,days)
        const reviews = totals(stats.reviews ?? {},report.current_start,days)
        const delta = before && now != null ? (now-before)/before : null
        return <Link key={icon} to={url}>
          <span>{rating ? <b aria-hidden="true">★</b> : <AdminIcon name={icon} size={18} />}{name}</span>
          <strong>{now==null?'–':<AnimatedValue value={now} format={format} />}</strong>
          <Trend values={rating ? dailyTotals.map((n,i)=>reviews[i]?n/reviews[i]:0) : dailyTotals} />
          <small>{t('Previous period')} · <bdi>{before==null?'–':format(before)}</bdi> {delta!=null && <bdi dir="ltr">{delta>0?'+':''}{number.format(delta*100)}%</bdi>}</small>
        </Link>
      })}
    </div> : request.status==='loading' ? <CardSkeleton label={t('Loading dashboard.')} count={4}/> : <p role="alert">{t('The dashboard could not be loaded.')} <button onClick={request.retry}>{t('Try again')}</button></p>}
    {children}
    {report && <div className={styles.charts}>
      <Earnings key={days+'-'+region+'-'+credits} current={current} previous={previous} start={report.current_start} days={days} title={title}/>
      <Distribution counts={report.distribution?.[region] ?? {}}/>
    </div>}
    <div className={styles.bottom}>
      {schedule}
      {report && <DashboardRegionMap regions={report.regions} series={series} start={report.current_start} days={days}
        selected={region} onSelect={setRegion} total={seriesTotal(daily,report.current_start,days)} moneyLabel={title} showFilter={false}/>}
    </div>
    {!!report?.recent?.length && <details className={[styles.panel,styles.recent].join(' ')}>
      <summary>{t('Recent bookings')}</summary>
      <ul>{report.recent.map(row => <li key={row.id}>
        <bdi>#{row.id}</bdi><strong>{row.service_name}</strong>
        <bdi>{row.booking_date}</bdi><small>{t(label(row.status))}</small>
      </li>)}</ul>
      <Link to="/vendor/bookings">{t('View all bookings')}</Link>
    </details>}
  </>
}
