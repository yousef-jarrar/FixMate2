import { useState } from 'react'
import { api } from '../../api'

function filenameFrom(header, fallback) {
  const match = /filename=(?:"([^"]+)"|([^;]+))/i.exec(header ?? '')
  return match?.[1] ?? match?.[2]?.trim() ?? fallback
}

export default function AdminDownload({ label, url, fallbackName, onSessionExpired }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function download() {
    setPending(true)
    setError('')
    try {
      const { data, headers } = await api.get(url, { responseType: 'blob' })
      const href = URL.createObjectURL(data)
      const link = document.createElement('a')
      link.href = href
      link.download = filenameFrom(headers['content-disposition'], fallbackName)
      link.click()
      setTimeout(() => URL.revokeObjectURL(href), 0)
    } catch (failure) {
      const status = failure.response?.status
      if (status === 401) onSessionExpired()
      else setError(status === 403 ? 'You do not have access to this file.' : 'Could not download the file. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <button type="button" disabled={pending} onClick={download}>{pending ? 'Downloading…' : label}</button>
      {error && <p role="alert">{error}</p>}
    </>
  )
}
