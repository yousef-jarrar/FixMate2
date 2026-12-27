import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import useSiteLanguage from './useSiteLanguage'
import styles from './experience.module.css'

export default function Experience() {
  const { pathname } = useLocation()
  const { language } = useSiteLanguage()
  const top = useRef(null)
  const [notice, setNotice] = useState(null)
  useEffect(() => {
    let timer
    function show(event) {
      setNotice({ text: event.detail, id: event.timeStamp })
      clearTimeout(timer)
      timer = setTimeout(() => setNotice(null), 4000)
    }
    function scroll() {
      const button = top.current
      const length = document.documentElement.scrollHeight - innerHeight
      button.hidden = scrollY < innerHeight || Boolean(document.querySelector('dialog[open]'))
      button.style.setProperty('--progress', Math.min(100, scrollY / Math.max(1, length) * 100) + '%')
    }
    scroll()
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('tekram:notice', show)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('tekram:notice', show)
    }
  }, [])

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const page = document.querySelector('main')
    page?.animate([{ opacity: .55, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 230, easing: 'ease-out' })
    if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return
    let active
    function reset() {
      active?.style.removeProperty('translate')
      active?.style.removeProperty('transform')
      active = null
    }
    function move(event) {
      if (!(event.target instanceof Element)) return
      const target = event.target.closest('[data-tilt],[data-magnet],main [data-site-button]')
      if (active !== target) reset()
      if (!target || target.disabled || target.querySelector('dialog[open]')) return
      active = target
      const box = target.getBoundingClientRect()
      const x = (event.clientX - box.left) / box.width - .5
      const y = (event.clientY - box.top) / box.height - .5
      if (target.hasAttribute('data-tilt')) target.style.transform = 'perspective(900px) rotateX(' + -y*6 + 'deg) rotateY(' + x*6 + 'deg)'
      else target.style.translate = x*8 + 'px ' + y*6 + 'px'
    }
    document.addEventListener('pointermove', move)
    document.addEventListener('pointerleave', reset)
    return () => {
      reset()
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', reset)
    }
  }, [pathname])

  return <>
    <button hidden ref={top} className={styles.top} aria-label={language === 'ar' ? 'العودة للأعلى' : 'Back to top'}
      onClick={() => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}>
      <span>↑</span>
    </button>
    <div role="status" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      {notice && <div key={notice.id} className={styles.toast}>
        <span aria-hidden="true" className={styles.success}>✓</span>{notice.text}
        <button type="button" aria-label={language === 'ar' ? 'إغلاق' : 'Close'} onClick={() => setNotice(null)}>×</button>
      </div>}
    </div>
  </>
}
