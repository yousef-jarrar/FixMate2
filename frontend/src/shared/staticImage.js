import images from '../../static-images.json'

export default function staticImage(path) {
  return images[path]
}

export const mobileHeroSources = [480, 720].map(width =>
  `${staticImage(`/fixmate/hero-amman-mobile-${width}.webp`)} ${width}w`,
).join(', ')
