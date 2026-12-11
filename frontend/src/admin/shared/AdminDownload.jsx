import { useAdminLocale } from '../adminLocale'
import AdminIconAction from './AdminIconAction'
import { useState } from 'react'
import { downloadDocument } from '../../api/documents'

function filenameFrom(header, fallback) {
  const match = /filename=(?:"([^"]+)"|([^;]+))/i.exec(header ?? '')
  return match?.[1] ?? match?.[2]?.trim() ?? fallback
}

export default function AdminDownload({ label, url, fallbackName, onSessionExpired }) {
  const { t } = useAdminLocale()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function download() {
    setPending(true)
    setError('')
    try {
      const { data, headers } = await downloadDocument(url)
      const href = URL.createObjectURL(data)
      const link = document.createElement('a')
      link.href = href
      link.download = filenameFrom(headers['content-disposition'], fallbackName)
      link.click()
      setTimeout(() => URL.revokeObjectURL(href), 0)
    } catch (failure) {
      const status = failure.response?.status
      if (status === 401) onSessionExpired()
      else setError(status === 403 ? t('You do not have access to this file.') : t('Could not download the file. Try again.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <AdminIconAction icon="download" label={pending ? "Downloading." : label} disabled={pending} onClick={download} />
      {error && <p role="alert">{error}</p>}
    </>
  )
}
