import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'
import siteStyles from './site.module.css'
import styles from './home-tour.module.css'

const frameCount = 150
const frameRoot = import.meta.env.BASE_URL + 'tekram-tour/'
const frameUrl = (index) => frameRoot + 'house-' + String(index).padStart(3, '0') + '.webp?v=doorway'
const stages = [
  { at: 0, ar: 'مرّر لتشوف البيت من جوّا', en: 'Scroll to look inside' },
  { at: .14, ar: 'الدخول إلى البيت', en: 'Entering the house' },
  { at: .25, ar: 'فحص لوحة القواطع', en: 'Checking the breaker panel' },
  { at: .42, ar: 'فحص وصلات المغسلة', en: 'Checking the sink plumbing' },
  { at: .54, ar: 'فحص فلتر المكيّف', en: 'Checking the AC filter' },
  { at: .71, ar: 'صيانة الغسالة', en: 'Servicing the washing machine' },
  { at: .83, ar: 'الفني عند المدخل', en: 'The technician heads to the door' },
  { at: .96, ar: 'انتهت الزيارة', en: 'The visit is complete' },
]

export default function HomeTour({ resume }) {
  const { t, language } = useSiteLanguage()
  const track = useRef(null)
  const panel = useRef(null)
  const canvas = useRef(null)
  const meter = useRef(null)
  const [stage, setStage] = useState(0)

  useEffect(() => {
    const area = track.current
    const view = panel.current
    const surface = canvas.current
    const progressBar = meter.current
    const context = surface.getContext('2d')
    if (!context) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce), (max-height: 580px)')
    const frames = new Map()
    let active = true
    let painted = -1
    let desired = 0
    let chapter = 0
    let pending = 0
    let request = 0
    let direction = 1

    function draw(index, image) {
      context.drawImage(image, 0, 0, surface.width, surface.height)
      surface.dataset.frame = index
      painted = index
    }

    function load(index) {
      if (index < 0 || index >= frameCount || frames.has(index) || pending >= 5) return
      const image = new Image()
      frames.set(index, image)
      pending++
      image.onload = () => {
        pending--
        if (!active || motion.matches) return
        if (index === desired || (painted !== -1 && Math.abs(index - desired) < Math.abs(painted - desired))) {
          draw(index, image)
        }
        preload()
      }
      image.onerror = () => { pending-- }
      image.src = frameUrl(index)
    }

    function preload() {
      if (motion.matches) return
      load(desired)
      for (let offset = 1; offset <= 9; offset++) {
        load(desired + offset * direction)
        load(desired - offset * direction)
      }
      for (const [index, image] of frames) {
        if (Math.abs(desired - index) > 14 && image.complete) frames.delete(index)
      }
    }

    function update() {
      request = 0
      if (motion.matches) {
        delete surface.dataset.frame
        painted = -1
        chapter = 0
        setStage(0)
        return
      }
      const height = area.offsetHeight - view.offsetHeight
      if (height <= 0) return
      const top = parseFloat(window.getComputedStyle(view).top) || 0
      const progress = Math.max(0, Math.min(1, (top - area.getBoundingClientRect().top) / height))
      const index = Math.round(progress * (frameCount - 1))
      const nextStage = stages.findLastIndex((item) => progress >= item.at)
      if (chapter !== nextStage) {
        chapter = nextStage
        setStage(chapter)
      }
      progressBar.style.setProperty('--tour-progress', progress)
      if (index !== desired) direction = index > desired ? 1 : -1
      desired = index
      const image = frames.get(index)
      if (index !== painted && image?.complete && image.naturalWidth) draw(index, image)
      preload()
    }

    function schedule() {
      if (!request) request = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    motion.addEventListener('change', schedule)
    return () => {
      active = false
      window.cancelAnimationFrame(request)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      motion.removeEventListener('change', schedule)
    }
  }, [])

  return (
    <section className={styles.tour} ref={track} aria-labelledby="site-home-title">
      <div className={styles.panel} ref={panel}>
        <div className={styles.grid}>
          <div className={styles.copy}>
            <p className={styles.eyebrow}>{t('Home maintenance in Jordan')}</p>
            <h1 id="site-home-title">{t('Need a home repair?')} <em>{t('Tekram.')}</em></h1>
            <div className={styles.actions}>
              <Link className={siteStyles['site-button']} data-site-button="" to="/services">
                {t('Browse maintenance services')} <AdminIcon name="next" size={17} />
              </Link>
              <a className={styles.diagnosis} href="#fixmate-diagnosis">{t('Diagnose the issue')}</a>
            </div>
            {resume && <Link className={siteStyles['site-resume']} to={resume}>{t('Continue where you left off')}</Link>}
          </div>
          <div className={styles.visual}>
            <img src={frameUrl(0)} width={960} height={600} alt={language === 'ar' ? 'بيت عمّاني من الحجر بسقف قرميد' : 'An Amman limestone house with a terracotta roof'} fetchPriority="high" />
            <canvas ref={canvas} width={960} height={600} aria-hidden="true" />
            <div className={styles.caption} ref={meter}>
              <span>{stages[stage][language === 'ar' ? 'ar' : 'en']}</span>
              <span className={styles.progress} aria-hidden="true" />
            </div>
          </div>
        </div>
        <nav className={styles.shortcuts} aria-label={t('Maintenance shortcuts')}>
          <a href="#site-categories">{t('Browse categories')} <AdminIcon name="next" size={17} /></a>
          <Link to="/technicians">{t('Meet the technicians')} <AdminIcon name="next" size={17} /></Link>
          <a href="#how-it-works">{t('How to book')} <AdminIcon name="next" size={17} /></a>
        </nav>
      </div>
    </section>
  )
}
