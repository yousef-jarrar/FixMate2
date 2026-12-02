import { useRef } from 'react'
import useAdminMutation from '../useAdminMutation'
import AdminDialog from './AdminDialog'

export default function AdminAction({
  label, title = label, description, method, url, data, formData, children,
  confirmLabel = 'Confirm', danger, icon, onComplete, onSessionExpired,
}) {
  const { run, pending, error, clearError } = useAdminMutation(onSessionExpired)
  const form = useRef(null)

  async function submit(event, close) {
    event.preventDefault()
    const result = await run({
      method,
      url,
      data: formData ? formData(new FormData(event.currentTarget)) : data,
      failureMessage: 'Could not complete the action. Try again.',
    })
    if (result.ok) {
      close()
      onComplete()
    }
  }

  return (
    <AdminDialog label={label} title={title} icon={icon} pending={pending} onOpen={() => {
      clearError()
      form.current.reset()
    }}>
      {close => (
        <form ref={form} className="admin-record-form" onSubmit={event => submit(event, close)}>
          {description && <p>{description}</p>}
          {children}
          {error && <p className="admin-record-error" role="alert" dir="auto">{error}</p>}
          <div className="admin-record-actions">
            <button type="button" disabled={pending} onClick={close}>Cancel</button>
            <button className={danger ? 'admin-record-danger' : 'dashboard-primary'} type="submit" disabled={pending}>
              {pending ? 'Saving…' : confirmLabel}
            </button>
          </div>
        </form>
      )}
    </AdminDialog>
  )
}
