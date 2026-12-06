import { useEffect, useRef } from 'react'
import AdminIconAction from '../admin/shared/AdminIconAction'
import VendorCatalogPicker from './VendorCatalogPicker'
import VendorOfferForm from './VendorOfferForm'
import useSiteLanguage from '../shared/useSiteLanguage'

export default function VendorOfferDialog({ selection, saving, error, revision, onClose, onSelect, onSave }) {
  const { t } = useSiteLanguage()
  const ref = useRef(null)
  const open = selection !== null
  const title = selection?.suggestion
    ? (selection.offer ? 'Edit rejected suggestion' : 'Suggest a new service')
    : (selection?.offer ? 'Edit offer' : 'Add a service')

  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className="admin-record-dialog vendor-offer-dialog"
      aria-labelledby="vendor-offer-dialog-title" aria-busy={saving}
      onCancel={event => {
        event.preventDefault()
        if (!saving) onClose()
      }}>
      {selection && (
        <>
          <header className="dashboard-panel-heading">
            <h2 id="vendor-offer-dialog-title">{t(title)}</h2>
            <AdminIconAction icon="close" label="Close dialog" disabled={saving} onClick={onClose} />
          </header>
          {error && <p className="admin-record-error" role="alert">{t(error)}</p>}
          {selection.offer || selection.service || selection.suggestion ? (
            <VendorOfferForm {...selection} saving={saving} onSave={onSave} onCancel={onClose} />
          ) : <VendorCatalogPicker revision={revision} onSelect={service => onSelect({ service })} />}
        </>
      )}
    </dialog>
  )
}
