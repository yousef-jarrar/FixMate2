import { useState } from 'react'
import useSiteLanguage from '../shared/useSiteLanguage'
import staticImage from '../shared/staticImage'

function tradePhoto(trade) {
  if (/electri|solar|network|كهرب|إنارة|طاق[ةه]|شبك/i.test(trade)) return staticImage('src/assets/site/vendor-electrical.jpg')
  if (/plumb|water|سباك|مياه/i.test(trade)) return staticImage('src/assets/site/vendor-plumbing.jpg')
  return staticImage('src/assets/site/vendor-maintenance.jpg')
}

export default function TechnicianPhoto({ technician, className }) {
  const { t } = useSiteLanguage()
  const [failedPhoto, setFailedPhoto] = useState(null)
  const hasPhoto = technician.photo_url && technician.photo_url !== failedPhoto
  const illustrative = !hasPhoto || /\/(assets\/demo\/technicians|fixmate\/demo-technicians)\//.test(technician.photo_url)
  const label = illustrative ? t('Illustrative technician photo') : ''

  return <img className={className} src={hasPhoto ? technician.photo_url : tradePhoto(technician.trade)}
    alt={label} title={label || undefined} loading="lazy" decoding="async"
    onError={hasPhoto ? () => setFailedPhoto(technician.photo_url) : undefined} />
}
