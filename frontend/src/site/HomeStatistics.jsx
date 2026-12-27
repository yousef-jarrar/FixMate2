import { useEffect, useRef, useState } from 'react'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'
import styles from './statistics.module.css'

const metrics = [
  ['technicians', 'users', 'فنيون متاحون للحجز', 'Bookable technicians'],
  ['services', 'tool', 'خدمات متاحة', 'Available services'],
  ['visits', 'check', 'زيارات مكتملة', 'Completed visits'],
]

export default function HomeStatistics({ statistics }) {
  const { language } = useSiteLanguage()
  const section = useRef(null)
  const [progress, setProgress] = useState(1)
  const ar = language === 'ar'
  const format = new Intl.NumberFormat(ar ? 'ar-JO' : 'en-JO')

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches || !window.IntersectionObserver) return
    let frame, timer
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      if (motion.matches) {
        setProgress(1)
        return
      }
      timer = setTimeout(stop, 1200)
      const start = performance.now()
      function step(now) {
        const progress = Math.min(1, Math.max(0, (now - start) / 1050))
        setProgress(1 - (1 - progress) ** 3)
        if (progress < 1) frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    }, { threshold: .2 })
    function stop() {
      observer.disconnect()
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      setProgress(1)
    }
    observer.observe(section.current)
    motion.addEventListener('change', stop)
    return () => {
      observer.disconnect()
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', stop)
    }
  }, [])

  return <dl ref={section} className={styles.stats} aria-label={ar ? 'تِكرَم بالأرقام' : 'Tekram in numbers'}>
    {metrics.map(([key, icon, arabic, english]) => <div key={key}>
      <dt>{ar ? arabic : english}</dt>
      <dd aria-label={format.format(statistics[key])}>
        <AdminIcon name={icon} size={21} /><bdi aria-hidden="true">{format.format(Math.round(statistics[key] * progress))}</bdi>
      </dd>
    </div>)}
  </dl>
}
