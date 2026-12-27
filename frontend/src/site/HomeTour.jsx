import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'
import siteStyles from './site.module.css'
import styles from './home-tour.module.css'

const frameCount = 150
const frameRoot = 'https://res.cloudinary.com/ly4vw1or/image/upload/fixmate/tekram-tour/5e9df700dfd3fab7/'
const localRoot = import.meta.env.BASE_URL + 'tekram-tour/'
const frameUrl = (index, root = import.meta.env.DEV ? localRoot : frameRoot) => root + 'house-' + String(index).padStart(3, '0') + '.webp'

function retryLocal(image, index) {
  if (!image.src.startsWith(frameRoot)) return false
  image.src = frameUrl(index, localRoot)
  return true
}
const stages = [
  { frame: 0, ar: 'مرّر لاستكشاف البيت', en: 'Scroll to explore', match: /carpentry|نجار/i, label: ['صيانة الأبواب', 'Door repairs'], end: 20, effect: 'door' },
  { frame: 21, ar: 'داخل البيت', en: 'Inside the house' },
  { frame: 34, ar: 'فحص لوحة القواطع', en: 'Checking the breakers', match: /electric|كهرب/i, label: ['كهرباء', 'Electrical'], end: 56, effect: 'light' },
  { frame: 60, ar: 'فحص وصلات المغسلة', en: 'Inspecting the sink', match: /plumb|سباك/i, label: ['سباكة', 'Plumbing'], end: 80, effect: 'water' },
  { frame: 81, ar: 'فحص المكيّف', en: 'Checking the AC', match: /conditioning|cooling|تكييف/i, label: ['تكييف وتدفئة', 'Heating & cooling'], end: 102, effect: 'air' },
  { frame: 106, ar: 'صيانة الغسالة', en: 'Servicing the washer', match: /appliance|الأجهزة/i, label: ['صيانة الأجهزة', 'Appliance repair'], end: 130, effect: 'spin' },
  { frame: 131, ar: 'الفني عند المدخل', en: 'At the doorstep' },
  { frame: 145, ar: 'انتهت الزيارة', en: 'Visit complete' },
]

// Pin positions are percentages of the original 960 × 600 camera frames.
const anchors = [
  [0,40,61],[8,44,60],[15,41,62],[20,44,59],
  [34,26,46],[40,36,44],[46,44,44],[50,44,44],[56,37,44],
  [60,87,55],[65,81,36],[70,59,34],[75,53,34],[80,48,48],
  [81,66,10],[86,61,32],[93,61,36],[100,61,36],[102,62,32],
  [106,12,78],[110,26,63],[115,44,62],[120,48,60],[126,42,62],[130,38,60],
]

function positionPin(view, index) {
  const next = anchors.findIndex(([frame]) => frame >= index)
  if (next < 0) return
  const [end, x, y] = anchors[next]
  const [start, left, top] = anchors[Math.max(0, next - 1)]
  const fraction = (index - start) / (end - start || 1)
  view.style.setProperty('--x', left + (x - left) * fraction + '%')
  view.style.setProperty('--y', Math.max(13, top + (y - top) * fraction) + '%')
}

const stops = [0, 46, 70, 93, 120, 149]

const prompts = [
  ['الكهرباء فصلت؟', 'Power out?'],
  ['في تسرّب مي؟', 'Leaking tap?'],
  ['المكيّف ما ببرّد؟', 'AC not cooling?'],
  ['الغسالة وقفت؟', 'Washer stopped?'],
]

function ChangingPrompt({ locale, stage }) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (stage !== 0) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const timer = setInterval(() => {
      if (!motion.matches && !document.hidden) setIndex(current => (current + 1) % prompts.length)
    }, 3800)
    return () => clearInterval(timer)
  }, [stage])
  const line = stage === 0 ? prompts[index][locale] : stages[stage][locale ? 'en' : 'ar']
  return <p className={styles.prompt} key={line}>{line} {stage === 0 && <strong>{locale ? 'Tekram.' : 'تِكرَم.'}</strong>}</p>
}

function ServicePin({ stage, categories, locale }) {
  const [open, setOpen] = useState(false)
  const category = categories.find(item => stage.match.test(item.name))
  const label = stage.label[locale]
  return <div className={styles.pin} data-effect={stage.effect}
    onKeyDown={e => { if (e.key === 'Escape') { setOpen(false); e.currentTarget.querySelector('button').focus() } }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
    <button type="button" aria-label={label} title={label} aria-expanded={open} onClick={() => setOpen(!open)}>
      <AdminIcon name={open ? 'close' : 'plus'} size={20} />
    </button>
    {open && <Link to={category ? '/services?category=' + category.id : '/services'}>
      <strong>{label}</strong><span>{locale ? 'View services' : 'عرض الخدمات'} ‹</span>
    </Link>}
  </div>
}

// Remove the uniform blue studio backdrop on exterior frames only.
function blendSky(context, surface, index) {
  if (index > 17 && index < 142) return
  const pixels = context.getImageData(0, 0, surface.width, Math.ceil(surface.height * .57))
  const data = pixels.data
  for (let i = 0; i < data.length; i += 4) {
    const distance = Math.max(Math.abs(data[i] - 165), Math.abs(data[i + 1] - 180), Math.abs(data[i + 2] - 191))
    if (distance < 22) data[i + 3] = (distance - 5) * 15
  }
  context.putImageData(pixels, 0, 0)
}

export default function HomeTour({ resume, categories = [] }) {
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
    const context = surface.getContext('2d', { willReadFrequently: true })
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
      context.clearRect(0, 0, surface.width, surface.height)
      context.drawImage(image, 0, 0, surface.width, surface.height)
      blendSky(context, surface, index)
      surface.dataset.frame = index
      positionPin(view, index)
      view.dataset.exterior = index < 15 || index >= 143
      const next = stages.findLastIndex(item => index >= item.frame)
      view.dataset.pin = index <= stages[next].end
      if (chapter !== next) {
        chapter = next
        setStage(next)
      }
      painted = index
    }

    function load(index) {
      if (index < 0 || index >= frameCount || frames.has(index) || pending >= 5) return
      const image = new Image()
      image.crossOrigin = 'anonymous'
      frames.set(index, image)
      pending++
      image.onload = () => {
        pending--
        if (!active) return
        if (motion.matches && index !== 0) { load(0); return }
        if (index === desired || (painted !== -1 && Math.abs(index - desired) < Math.abs(painted - desired))) {
          draw(index, image)
        }
        preload()
      }
      image.onerror = () => {
        if (active && retryLocal(image, index)) return
        pending--
        if (active && motion.matches && index !== 0) load(0)
        else if (active) preload()
      }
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
        desired = 0
        const first = frames.get(0)
        if (first?.naturalWidth) draw(0, first)
        else load(0)
        return
      }
      const height = area.offsetHeight - view.offsetHeight
      if (height <= 0) return
      const top = parseFloat(window.getComputedStyle(view).top) || 0
      const progress = Math.max(0, Math.min(1, (top - area.getBoundingClientRect().top) / height))
      const index = Math.round(progress * (frameCount - 1))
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

  const locale = language === 'ar' ? 0 : 1
  const current = stages[stage]
  function jumpTo(frame) {
    const view = panel.current
    const area = track.current
    const top = area.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(view).top)
    window.scrollTo({ top: top + (area.offsetHeight - view.offsetHeight) * frame / (frameCount - 1), behavior: 'smooth' })
  }

  function move(e) {
    if (e.pointerType !== 'mouse' || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return
    const box = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--turn', ((e.clientX - box.left) / box.width - .5) * 5 + 'deg')
    e.currentTarget.style.setProperty('--tilt', (.5 - (e.clientY - box.top) / box.height) * 4 + 'deg')
  }

  return (
    <section className={`${siteStyles['site-wrap']} ${styles.tour}`} ref={track} aria-labelledby="site-home-title">
      <div className={styles.panel} ref={panel} data-stage={stage} onPointerMove={move}
        onPointerLeave={e => { e.currentTarget.style.removeProperty('--turn'); e.currentTarget.style.removeProperty('--tilt') }}>
        <div className={styles.grid}>
          <div className={styles.copy}>
            <Link className={styles.quick} to="/nearby">
              <i />{locale ? 'Quick repair within an hour' : 'إصلاح سريع خلال ساعة'} <AdminIcon name="next" size={16} />
            </Link>
            <h1 id="site-home-title">{t('Need a home repair?')} <em>{t('Tekram.')}</em></h1>
            <ChangingPrompt locale={locale} stage={stage} />
            <div className={styles.actions}>
              <Link data-magnet="" className={styles.primary} to="/services">{t('Browse services')} <AdminIcon name="next" size={18} /></Link>
              <a className={styles.diagnosis} href="#fixmate-diagnosis"><AdminIcon name="sparkles" size={18} />{locale ? 'AI diagnosis' : 'شخّص بالذكاء الاصطناعي'}</a>
            </div>
            {resume && <Link className={siteStyles['site-resume']} to={resume}>{t('Continue where you left off')}</Link>}
          </div>
          <div className={styles.visual}>
            <div className={styles.scene}>
              <img src={frameUrl(0)} onError={event => retryLocal(event.currentTarget, 0)} width={960} height={600}
                alt={locale ? 'An Amman limestone house with a terracotta roof' : 'بيت عمّاني من الحجر بسقف قرميد'} fetchPriority="high" />
              <canvas ref={canvas} width={960} height={600} aria-hidden="true" />
            </div>
            {current.label && <ServicePin key={stage} stage={current} categories={categories} locale={locale} />}
          </div>
        </div>
        <nav className={styles.rail} aria-label={locale ? 'House tour' : 'جولة البيت'}>
          <span ref={meter} />
          {stops.map(frame => {
            const item = stages.findLast(entry => entry.frame <= frame)
            const title = frame === 0 ? (locale ? 'Front door' : 'مدخل البيت') : item[locale ? 'en' : 'ar']
            return <button key={frame} type="button" title={title} aria-label={title} aria-current={current === item ? 'step' : undefined}
              style={{ top: frame / (frameCount - 1) * 100 + '%' }} onClick={() => jumpTo(frame)} />
          })}
        </nav>
        <div className={styles.footer}>
          <div className={styles.caption}>
            <bdi>{String(stage + 1).padStart(2, '0')} / 08</bdi>
            <span>{stage === 0 ? current[locale ? 'en' : 'ar'] : locale ? 'Scroll to explore' : 'مرّر لاستكشاف البيت'}</span>
          </div>
          <nav className={styles.shortcuts} aria-label={t('Maintenance shortcuts')}>
            <Link to="/technicians">{t('Meet the technicians')}</Link>
            <a href="#how-it-works">{t('How to book')}</a>
            <a href="#site-categories">{locale ? 'Skip to services' : 'تجاوز الجولة للخدمات'} <span>↓</span></a>
          </nav>
        </div>
      </div>
    </section>
  )
}
