import useSiteLanguage from '../shared/useSiteLanguage'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import useAuth from '../useAuth'
import TechnicianApplicationForm from './TechnicianApplicationForm'
import '../App.css'

const endpoint = '/api/technician-application'
const statusLabels = { pending: 'Pending review', approved: 'Approved', rejected: 'Rejected' }

export default function TechnicianApplicationPage() {
  const { t } = useSiteLanguage()
  const { user, expireSession } = useAuth()
  const [application, setApplication] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [refreshCount, setRefreshCount] = useState(0)
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [errors, setErrors] = useState({})

  function refreshStatus() {
    setLoading(true)
    setLoadError('')
    setRefreshCount(count => count + 1)
  }

  useEffect(() => {
    const controller = new AbortController()

    async function loadStatus() {
      try {
        const { data } = await api.get(endpoint, { signal: controller.signal })
        setApplication(data.data)
      } catch (failure) {
        if (controller.signal.aborted) return
        if (failure.response?.status === 401) expireSession()
        else setLoadError('Could not load your application status.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadStatus()
    return () => controller.abort()
  }, [expireSession, refreshCount])

  async function submitApplication(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSaving(true)
    setErrors({})
    setSubmitError('')

    try {
      await api.get('/sanctum/csrf-cookie')
      const { data } = await api.post(endpoint, form)
      setApplication(data.data)
    } catch (failure) {
      const status = failure.response?.status
      if (status === 401 || status === 419) {
        expireSession()
      } else if (status === 409 || status === 403) {
        refreshStatus()
      } else if (status === 422) {
        setErrors(failure.response.data.errors ?? {})
        setSubmitError('Check the highlighted fields and try again.')
      } else {
        setSubmitError('Could not submit your application. Try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-card auth-card--application" aria-busy={loading || saving}>
        <Link className="auth-link" to={user.role === 'vendor' ? '/vendor/account' : '/profile'}>{t("Back to account")}</Link>
        <h1>{t("Technician application")}</h1>
        {loading && <p role="status">{t("Checking application status…")}</p>}
        {loadError && <p className="auth-error" role="alert">{loadError}</p>}
        {application && (
          <div role="status">
            <p><strong>{statusLabels[application.status]}</strong></p>
            <p>{application.work_type}</p>
            {application.applied_at && <p>{t("Submitted on")} {application.applied_at}</p>}
          </div>
        )}
        {!loading && (loadError || application?.status === 'pending') && (
          <button type="button" onClick={refreshStatus}>{t("Refresh status")}</button>
        )}
        {!loading && !loadError && !application && (user.role === 'customer' ? (
          <>
            {submitError && <p className="auth-error" role="alert">{submitError}</p>}
            <TechnicianApplicationForm onSubmit={submitApplication} saving={saving} errors={errors} />
          </>
        ) : <p>{t("No application found for this account.")}</p>)}
      </section>
    </div>
  )
}
