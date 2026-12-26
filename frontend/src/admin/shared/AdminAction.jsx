import { useAdminLocale } from '../adminLocale'
import AdminIconAction from './AdminIconAction'
import { useRef } from 'react'
import useAdminMutation from '../useAdminMutation'
import AdminDialog from './AdminDialog'
import recordsStyles from './records.module.css'
import vendorAvailabilityStyles from '../../vendor/vendor-availability.module.css'

export default function AdminAction({
  label, title = label, description, method, url, data, formData, children,
  confirmLabel = 'Confirm', showLabel, danger, icon = 'check', onComplete, onSessionExpired,
}) {
  const { t } = useAdminLocale()
  const { run, pending, error, clearError } = useAdminMutation(onSessionExpired)
  const form = useRef(null)

  async function submit(event, close) {
    event.preventDefault()
    const result = await run({
      method,
      url,
      data: formData ? formData(new FormData(event.currentTarget)) : data,
      failureMessage: t('Could not complete the action. Try again.'),
    })
    if (result.ok) {
      close()
      onComplete()
    }
  }

  return (
    <AdminDialog showLabel={showLabel} label={label} title={title} icon={icon} danger={danger} pending={pending} onOpen={() => {
      clearError()
      form.current.reset()
    }}>
      {close => (
        <form ref={form} className={`${recordsStyles['admin-record-form']} ${vendorAvailabilityStyles['admin-record-form']}`} onSubmit={event => submit(event, close)}>
          {description && <p>{description}</p>}
          {children}
          {error && <p className={recordsStyles['admin-record-error']} role="alert" dir="auto">{error}</p>}
          <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="" data-labeled={showLabel || undefined}>
            <AdminIconAction showLabel={showLabel} icon={showLabel ? 'back' : 'close'} directional={showLabel} label={showLabel ? 'Go back' : 'Cancel'} disabled={pending} onClick={close} />
            <AdminIconAction showLabel={showLabel} icon={icon} label={pending ? 'Saving…' : confirmLabel} danger={danger} type="submit" disabled={pending} />
          </div>
        </form>
      )}
    </AdminDialog>
  )
}
