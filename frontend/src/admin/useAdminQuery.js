import { useEffect, useState } from 'react'
import { api } from '../api'

export default function useAdminQuery(url, onSessionExpired) {
  const [result, setResult] = useState(null)
  const [latestData, setLatestData] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const { data } = await api.get(url, { signal: controller.signal })
        if (controller.signal.aborted) return
        setLatestData(data)
        setResult({ url, attempt, status: 'ready', data })
      } catch (failure) {
        if (controller.signal.aborted) return
        const response = failure.response
        if (response?.status === 401) {
          onSessionExpired()
        } else {
          setResult({
            url,
            attempt,
            status: response?.status === 403 ? 'forbidden' : 'error',
            httpStatus: response?.status,
            errors: response?.status === 422 ? response.data.errors : undefined,
          })
        }
      }
    }

    load()
    return () => controller.abort()
  }, [url, attempt, onSessionExpired])

  function retry() {
    setAttempt((previous) => previous + 1)
  }

  const request = result?.url === url && result.attempt === attempt
    ? result
    : { status: 'loading' }

  return { ...request, latestData, retry }
}
