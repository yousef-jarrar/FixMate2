import { useCallback, useEffect, useState } from 'react'
import { requestData } from '../api'
import { useAdminLocale } from './adminLocale'

export default function useAdminQuery(url, onSessionExpired) {
  const { language } = useAdminLocale()
  const [result, setResult] = useState(null)
  const [latestData, setLatestData] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!url) return

    const controller = new AbortController()

    async function load() {
      try {
        const data = await requestData(url, { signal: controller.signal })
        if (controller.signal.aborted) return
        setLatestData({ language, data })
        setResult({ url, attempt, language, status: 'ready', data })
      } catch (failure) {
        if (controller.signal.aborted) return
        const response = failure.response
        if (response?.status === 401) {
          onSessionExpired()
        } else {
          setResult({
            url,
            attempt,
            language,
            status: response?.status === 403 ? 'forbidden' : 'error',
            httpStatus: response?.status,
            errors: response?.status === 422 ? response.data.errors : undefined,
          })
        }
      }
    }

    load()
    return () => controller.abort()
  }, [url, attempt, language, onSessionExpired])

  const retry = useCallback(() => {
    setAttempt((previous) => previous + 1)
  }, [])

  const request = result?.url === url && result.attempt === attempt && result.language === language
    ? result
    : { status: url ? 'loading' : 'idle' }

  return { ...request, latestData: latestData?.language === language ? latestData.data : null, retry }
}
