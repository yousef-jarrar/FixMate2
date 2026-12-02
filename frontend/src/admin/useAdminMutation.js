import { useAdminLocale } from './adminLocale'
import { useState } from 'react'
import { api } from '../api'

export default function useAdminMutation(onSessionExpired) {
  const { t } = useAdminLocale()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function run({ method, url, data, failureMessage, field }) {
    setError('')
    setPending(true)

    try {
      await api.get('/sanctum/csrf-cookie')
      await api.request({ method, url, data })
      return { ok: true }
    } catch (failure) {
      const response = failure.response
      if (response?.status === 401) {
        onSessionExpired()
      } else if (response?.status === 403) {
        setError(t('Administrator access is required.'))
      } else {
        const validation = response?.status === 422 ? response.data : null
        const fieldError = field ? validation?.errors?.[field]?.[0] : Object.values(validation?.errors ?? {}).flat()[0]
        setError(fieldError || validation?.message || failureMessage)
      }
      return { ok: false, status: response?.status }
    } finally {
      setPending(false)
    }
  }

  return { run, pending, error, clearError: () => setError('') }
}
