import { useEffect, useRef, useState } from 'react'
import useSiteLanguage from './useSiteLanguage'

let leaflet
const amman = [31.95, 35.93]

function loadMap() {
  if (!leaflet) leaflet = new Promise((resolve, reject) => {
    const stylesheet = document.createElement('link')
    stylesheet.rel = 'stylesheet'
    stylesheet.href = '/leaflet/leaflet.css'
    document.head.append(stylesheet)
    const script = document.createElement('script')
    script.src = '/leaflet/leaflet.js'
    script.onload = () => resolve(window.L)
    script.onerror = () => {
      stylesheet.remove()
      script.remove()
      leaflet = undefined
      reject(new Error('The map is unavailable.'))
    }
    document.head.append(script)
  })
  return leaflet
}

export default function LocationMap({ position, offers, onPick, areaCenter, pinLabel }) {
  const { t } = useSiteLanguage()
  const element = useRef(null)
  const [view, setView] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let map
    let active = true
    loadMap().then(L => {
      if (!active) return
      map = L.map(element.current).setView(amman, 12)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map)
      setView({ map, L })
    }).catch(failure => { if (active) setError(failure.message) })

    return () => { active = false; map?.remove() }
  }, [])

  useEffect(() => {
    if (!view) return
    const observer = new ResizeObserver(() => view.map.invalidateSize({ animate: false }))
    observer.observe(element.current)
    return () => observer.disconnect()
  }, [view])

  const selectedLabel = pinLabel || t('Visit location pinned')
  useEffect(() => {
    if (!view) return
    const { map, L } = view
    const markers = L.layerGroup().addTo(map)
    const locations = []
    if (position) {
      locations.push(position)
      const caption = document.createElement('span')
      caption.textContent = selectedLabel
      L.circleMarker(position, { color: '#154c36', radius: 10, className: offers?.length ? 'dispatch-pulse' : '' }).addTo(markers).bindTooltip(caption)
    }
    let delay = 0
    for (const offer of offers ?? []) {
      if (offer.latitude == null || offer.longitude == null) continue
      const point = [offer.latitude, offer.longitude]
      locations.push(point)
      const caption = document.createElement('span')
      caption.textContent = offer.technician
      const marker = L.circleMarker(point, { color: '#10444b', fillColor: '#ff853c', fillOpacity: .9, radius: 8 })
        .addTo(markers).bindTooltip(caption)
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        marker.getElement()?.animate([{ opacity: 0 }, { opacity: 1 }], { delay, duration: 340, fill: 'backwards' })
        delay = Math.min(950, delay + 110)
      }
    }
    if (locations.length > 1) map.fitBounds(locations, { padding: [22, 22], maxZoom: 14 })
    else if (position) map.setView(position, Math.max(map.getZoom(), 16))
    else if (areaCenter) map.setView(areaCenter.point, areaCenter.zoom)
    return () => markers.remove()
  }, [view, position, offers, selectedLabel, areaCenter])

  useEffect(() => {
    if (!view || !onPick) return
    const { map } = view
    const pick = ({ latlng }) => onPick([latlng.lat, latlng.lng])
    map.on('click', pick)
    return () => map.off('click', pick)
  }, [view, onPick])

  return <>
    <div ref={element} style={{ height: 'var(--location-map-height, 19rem)', isolation: 'isolate', borderRadius: '.7rem', background: '#edf3ef' }} role="region" aria-label={t('Location map')}
      onKeyDown={event => {
        if (event.key !== 'Enter' || event.target !== element.current || !view || !onPick) return
        event.preventDefault()
        const center = view.map.getCenter()
        onPick([center.lat, center.lng])
      }} />
    {error && <p role="alert">{t(error)}</p>}
  </>
}
