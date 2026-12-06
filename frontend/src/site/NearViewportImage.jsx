import { useEffect, useRef, useState } from 'react'

export default function NearViewportImage({ src, srcSet, sizes, alt = '', width, height }) {
  const image = useRef(null)
  const [nearViewport, setNearViewport] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setNearViewport(true)
      observer.disconnect()
    }, { rootMargin: '180px 0px' })
    observer.observe(image.current)
    return () => observer.disconnect()
  }, [])

  return <img ref={image} src={nearViewport ? src : undefined} srcSet={nearViewport ? srcSet : undefined}
    sizes={sizes} alt={alt} width={width} height={height} fetchPriority="low" decoding="async" />
}
