import { useEffect, useState } from 'react'

export default function AnimatedValue({ value, format }) {
  const [progress, setProgress] = useState(1)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame
    const start = performance.now()
    function tick(now) {
      const fraction = Math.max(0, Math.min(1, (now - start) / 480))
      setProgress(1 - (1 - fraction) ** 3)
      if (fraction < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <span aria-label={format(value)}><span aria-hidden="true">{format(progress === 1 ? value : Math.round(value * progress))}</span></span>
}
