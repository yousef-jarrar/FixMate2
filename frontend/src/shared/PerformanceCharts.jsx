import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdminLocale } from '../admin/adminLocale'
import { label } from '../admin/shared/adminDisplay'
import { dashboardDate, dashboardMoney } from './dashboardReport'
import styles from '../vendor/vendor-home.module.css'

function points(values, width, height, max) {
  return values.map((v,i) => [i * width / (values.length - 1), height - v / max * height].join(',')).join(' ')
}

export function Trend({ values }) {
  return <svg aria-hidden="true" viewBox="0 -2 96 28"><polyline fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" points={points(values,96,24,Math.max(...values,1))} /></svg>
}

export function Earnings({ current, previous, start, days, title, link = '/vendor/wallet', linkLabel = 'Earnings', children }) {
  const { t, language } = useAdminLocale()
  const [index, setIndex] = useState(null)
  const max = Math.max(1,...current,...previous)
  const date = new Intl.DateTimeFormat(language + '-JO',{day:'numeric',month:'numeric',timeZone:'UTC'})
  const step = days / current.length
  const selected = Math.min(index ?? current.length - 1, current.length - 1)
  const period = i => date.formatRange(dashboardDate(start,i*step),dashboardDate(start,(i+1)*step-1))
  const money = n => dashboardMoney(n,language) + ' ' + t('JOD')
  return <section className={styles.panel}>
    <header><h2>{title}</h2><Link to={link}>{t(linkLabel)}</Link></header>
    <div className={styles.legend}><bdi>{period(selected)}</bdi>
      <span>{t('Current period')} <bdi>{money(current[selected])}</bdi></span>
      <span>{t('Previous period')} <bdi>{money(previous[selected])}</bdi></span>
    </div>
    <div className={styles.graph} style={{ '--inset': (50/current.length)+'%' }} dir="ltr">
      <svg key={current.join()} data-earnings="" viewBox="0 0 600 160" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="vendor-fill" x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".35"/><stop offset="1" stopColor="currentColor" stopOpacity=".02"/></linearGradient></defs>
        <polygon points={'0,160 '+points(current,600,160,max)+' 600,160'} fill="url(#vendor-fill)" />
        <polyline points={points(previous,600,160,max)} stroke="var(--tekram-teal)" strokeDasharray="6 5" strokeWidth="2" fill="none" />
        <polyline points={points(current,600,160,max)} stroke="currentColor" strokeWidth="3" strokeLinejoin="round" fill="none" />
      </svg>
      {current.map((v,i) => <button key={i} type="button" aria-pressed={i===selected}
        aria-label={period(i)+' · '+money(v)+' · '+t('Previous period')+' '+money(previous[i])}
        onPointerEnter={() => setIndex(i)} onFocus={() => setIndex(i)} onClick={() => setIndex(i)}
        style={{'--height': v/max * 100+'%'}}>{date.format(dashboardDate(start,i*step))}</button>)}
    </div>
    <small>{language==='ar' ? 'اختر نقطة لعرض قيمة الفترة' : 'Select a point to see its total'}</small>
    {children}
  </section>
}

const colors = ['var(--tekram-teal)','var(--tekram-primary)','#758fca','#bb7d90','#a89963','#8b76aa','#5e9aab','#b96242']
export function Distribution({ counts, link = '/vendor/bookings' }) {
  const { t, language } = useAdminLocale()
  const rows = Object.entries(counts).sort((a,b) => b[1]-a[1])
  const total = rows.reduce((sum,[,n])=>sum+n,0)
  const stops = rows.map(([,n],i) => {
    const before = rows.slice(0,i).reduce((sum,[,count])=>sum+count,0)
    return colors[i%colors.length]+' '+before/total*100+'% '+(before+n)/total*100+'%'
  })
  return <section className={styles.panel}>
    <header><h2>{language==='ar'?'حالات الحجوزات':'Booking status'}</h2><Link to={link}>{t('Bookings')}</Link></header>
    <div className={styles.split}>
      <div key={stops.join()} data-distribution="" className={styles.ring} style={{background: total ? 'conic-gradient('+stops.join(',')+')' : 'var(--tekram-soft)'}}><strong>{total}</strong></div>
      <ul>{rows.map(([key,n],i)=><li key={key}><i style={{background:colors[i%colors.length]}}/>{t(label(key))}<b>{n}</b></li>)}</ul>
    </div>
    <small>{language==='ar'?'حسب تاريخ الزيارة في الفترة المختارة':'By scheduled visit date in this period'}</small>
  </section>
}
