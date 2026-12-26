import { useEffect, useState } from 'react'
import { searchRepairLocation } from '../api/bookings'

export default function useRepairArea(area) {
  const [view, setView] = useState(null)

  useEffect(() => {
    if (!area) return

    const controller = new AbortController()
    searchRepairLocation(area, undefined, controller.signal)
      .then(matches => {
        if (!controller.signal.aborted) setView({ area, center: matches[0] ?? null })
      })
      .catch(() => {
        if (!controller.signal.aborted) setView({ area, center: null })
      })

    return () => controller.abort()
  }, [area])

  return view?.area === area ? view : null
}
