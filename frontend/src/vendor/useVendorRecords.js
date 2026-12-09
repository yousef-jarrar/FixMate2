import { useCallback, useState } from 'react'
import { api } from '../api'
import useAuth from '../useAuth'
import useVendorListing from './useVendorListing'

export default function useVendorRecords(endpoint, filters = '', search = '') {
  const { expireSession } = useAuth()
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const listing = useVendorListing(endpoint + filters, page, search, revision)

  const reload = useCallback(() => {
    setRevision(value => value + 1)
  }, [])

  async function change(method, id, fields) {
    setSaving(true)
    setError('')
    try {
      await api.get('/sanctum/csrf-cookie')
      await api.request({ method, url: id ? `${endpoint}/${id}` : endpoint, data: fields })
      if (method === 'post' || (method === 'delete' && listing.items?.length === 1)) setPage(1)
      reload()
      return true
    } catch (failure) {
      const { status, data } = failure.response ?? {}
      if (status === 401 || status === 419) expireSession()
      else if (status === 422) setError(Object.values(data.errors ?? {}).flat()[0] || 'Check the details and try again.')
      else if (status === 409) {
        setError(data.message || 'This record changed. Try again.')
        reload()
      } else setError('Could not save the change. Try again.')
      return false
    } finally {
      setSaving(false)
    }
  }

  return { listing, setPage, reload, saving, error, change }
}
