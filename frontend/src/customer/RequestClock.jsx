import { useEffect, useState } from 'react'
import styles from './repair-signal.module.css'

export default function RequestClock({ deadline, minutes, refresh }) {
  const [now, setNow] = useState(Date.now)
  const end = Date.parse(deadline)
  const seconds = Math.max(0, Math.ceil((end - now) / 1000))
  useEffect(() => {
    if (!Number.isFinite(end)) return
    const timer = setInterval(() => {
      const time = Date.now()
      setNow(time)
      if (time >= end) {
        clearInterval(timer)
        refresh()
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [end, refresh])
  if (!Number.isFinite(seconds) || !minutes) return null
  return <span className={styles.clock} role="timer" dir="ltr" aria-live="off"
    style={{ '--left': Math.min(100, seconds / (minutes * 60) * 100) + '%' }}>
    <b>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</b>
  </span>
}
