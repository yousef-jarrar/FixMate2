import { useEffect, useState } from 'react'
import { requestData } from '../api'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'

export default function useVendorListing(endpoint, page, search, revision) {
  const { expireSession } = useAuth()
  const { language } = useSiteLanguage()
  const [result, setResult] = useState(null)
  const key = JSON.stringify([endpoint, page, search, revision, language])

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const data = await requestData(endpoint, {
          params: { page, search: search || undefined },
          signal: controller.signal,
        })
        if (!controller.signal.aborted) {
          setResult({
            key, items: data.data, pagination: data.pagination ?? data.meta ?? data,
            netServiceEarnings: data.net_service_earnings, openCount: data.open_count,
          })
        }
      } catch (failure) {
        if (controller.signal.aborted) return
        if (failure.response?.status === 401) expireSession()
        else setResult({ key, error: 'Could not load this page. Please try again.' })
      }
    }

    load()
    return () => controller.abort()
  }, [endpoint, page, search, key, expireSession])

  return result?.key === key ? result : { loading: true }
}
