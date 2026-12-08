import staticImage from '../shared/staticImage'

export default function serviceImage(category) {
  const name = category.toLowerCase()
  if (name.includes('plumb') || name.includes('سباك') || name.includes('مياه')) return staticImage('src/assets/site/category-plumbing.jpg')
  if (name.includes('electr') || name.includes('كهرب')) return staticImage('src/assets/site/category-electrical.jpg')
  if (name.includes('carpent') || name.includes('نجار') || name.includes('الأثاث')) return staticImage('src/assets/site/category-carpentry.jpg')
  if (name.includes('cooling') || name.includes('air conditioning') || name.includes('تكييف')) return staticImage('src/assets/site/category-cooling.jpg')
  if (name.includes('clean') || name.includes('تنظيف')) return staticImage('src/assets/site/category-cleaning.jpg')
  return staticImage('src/assets/site/category-maintenance.jpg')
}
