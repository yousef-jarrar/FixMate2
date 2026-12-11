import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'
import useRatingScore from '../shared/useRatingScore'
import TechnicianPhoto from './TechnicianPhoto'
import quickRepairStyles from '../customer/quick-repair.module.css'
import homeMaintenanceHouseStyles from './home-maintenance-house.module.css'
import homeSectionsStyles from './home-sections.module.css'
import siteStyles from './site.module.css'
import techniciansStyles from './technicians.module.css'

function cycleWidth(track, count) {
  return track.children[count].getBoundingClientRect().left - track.firstElementChild.getBoundingClientRect().left
}

function positionInMiddleCycle(position, width) {
  return width + ((position % width + width) % width)
}

function TechnicianCard({ technician, duplicate = false }) {
  const { t, direction } = useSiteLanguage()
  const ratingScore = useRatingScore()
  return <Link className={homeSectionsStyles['site-featured-tech']} dir={direction} to={'/technicians/' + technician.id} tabIndex={duplicate ? -1 : undefined} aria-hidden={duplicate || undefined}>
    <span className={homeSectionsStyles['site-featured-tech-media']}><TechnicianPhoto technician={technician} className={homeSectionsStyles['site-featured-tech-photo']} /></span>
    <span className={homeSectionsStyles['site-featured-tech-body']}>
      <small dir="auto">{technician.trade}</small>
      <strong dir="auto">{technician.name}</strong>
      <span className={homeSectionsStyles['site-featured-tech-meta']}>
        {technician.location && <span><AdminIcon name="pin" size={15} /><bdi>{technician.location}</bdi></span>}
        <span className={homeSectionsStyles['site-featured-tech-rating']}>{technician.rating != null ? <><span aria-hidden="true">★</span><span className={`${homeSectionsStyles['site-sr-label']} ${siteStyles['site-sr-label']}`}>{t('Rating')}</span><bdi dir="ltr">{ratingScore(technician.rating)}</bdi></> : t('No reviews yet')}</span>
      </span>
      <span className={homeSectionsStyles['site-featured-tech-link']}>{t('View technician profile')} <AdminIcon name="next" size={17} /></span>
    </span>
  </Link>
}

export default function HomeTechnicians({ technicians }) {
  const { t } = useSiteLanguage()
  const track = useRef(null)
  const interaction = useRef(0)
  const count = technicians.length
  const looping = count > 1

  useEffect(() => {
    if (!looping) return
    const node = track.current
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const supportsHover = matchMedia('(hover: hover)')
    const carousel = node.closest('.site-technician-carousel')
    let width = 0
    let frame = 0
    let lastFrame = 0
    let position = null
    let visible = false

    function syncAnimation() {
      cancelAnimationFrame(frame)
      if (width > 0 && visible && !motion.matches) {
        lastFrame = performance.now()
        frame = requestAnimationFrame(animate)
      }
    }

    function animate(time) {
      const isInteracting = carousel.querySelector(':focus-visible') || (supportsHover.matches && node.matches(':hover'))
      if (!document.hidden && !isInteracting && performance.now() - interaction.current > 1600) {
        const next = (position ?? node.scrollLeft) + Math.min(time - lastFrame, 50) * .034
        position = positionInMiddleCycle(next, width)
        node.scrollLeft = position
      } else position = null
      lastFrame = time
      frame = requestAnimationFrame(animate)
    }

    const size = new ResizeObserver(() => {
      const previousWidth = width
      width = cycleWidth(node, count)
      if (width > 0 && width !== previousWidth) {
        node.scrollLeft = previousWidth
          ? positionInMiddleCycle(node.scrollLeft * width / previousWidth, width)
          : width
      }
      position = null
      syncAnimation()
    })
    size.observe(node)
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) interaction.current = performance.now()
      syncAnimation()
    }, { threshold: .25 })
    visibility.observe(node)
    motion.addEventListener('change', syncAnimation)
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      visibility.disconnect()
      motion.removeEventListener('change', syncAnimation)
    }
  }, [count, looping])

  function move(direction) {
    const node = track.current
    const width = cycleWidth(node, count)
    if (width <= 0) return
    interaction.current = performance.now()
    const current = positionInMiddleCycle(node.scrollLeft, width)
    if (Math.abs(current - node.scrollLeft) > 1) node.scrollLeft = current
    node.scrollBy({ left: direction * width / count, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

  return <section className={`${siteStyles['site-wrap']} ${siteStyles['site-section']} ${homeSectionsStyles['site-home-technicians']}`} aria-labelledby="site-home-technicians">
    <div className={`${quickRepairStyles['site-section-heading']} ${homeMaintenanceHouseStyles['site-section-heading']} ${siteStyles['site-section-heading']}`}>
      <h2 id="site-home-technicians">{t('Meet the technicians')}</h2>
      <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to="/technicians">{t('View all technicians')} <AdminIcon name="next" size={17} /></Link>
    </div>
    <div className="site-technician-carousel" data-looping={looping}>
      <div id="site-technician-track" className={homeSectionsStyles['site-technician-track']} ref={track} dir="ltr" role="region"
        aria-label={t('Technician cards')} tabIndex={looping ? 0 : undefined}
        onPointerDown={() => { interaction.current = performance.now() }} onWheel={() => { interaction.current = performance.now() }}>
        {(looping ? [-1, 0, 1] : [0]).flatMap(copy => technicians.map(technician =>
          <TechnicianCard key={copy + '-' + technician.id} technician={technician} duplicate={copy !== 0} />))}
      </div>
      {looping && <div className={homeSectionsStyles['site-carousel-controls']}>
        <button type="button" className="site-carousel-previous" aria-label={t('Previous technician')} aria-controls="site-technician-track" onClick={() => move(-1)}><AdminIcon name="back" /></button>
        <button type="button" className="site-carousel-next" aria-label={t('Next technician')} aria-controls="site-technician-track" onClick={() => move(1)}><AdminIcon name="next" /></button>
      </div>}
    </div>
  </section>
}
