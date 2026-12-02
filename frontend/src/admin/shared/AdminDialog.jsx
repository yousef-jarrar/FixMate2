import { useEffect, useId, useRef, useState } from 'react'
import AdminIcon from './AdminIcon'

export default function AdminDialog({ label, title, icon, pending, onOpen, children }) {
  const ref = useRef(null)
  const id = useId()
  const [opened, setOpened] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (opened && !dialog.open) dialog.showModal()
    if (!opened && dialog.open) dialog.close()
  }, [opened])

  function open() {
    onOpen?.()
    setOpened(true)
  }

  return (
    <>
      <button type="button" onClick={open} aria-haspopup="dialog" aria-label={icon ? label : undefined}
        title={icon ? label : undefined} className={icon ? 'admin-icon-button' : undefined}>
        {icon ? <AdminIcon name={icon} /> : label}
      </button>
      <dialog
        className="admin-record-dialog"
        ref={ref}
        aria-labelledby={id}
        aria-busy={pending}
        onClose={() => setOpened(false)}
        onCancel={event => { if (pending) event.preventDefault() }}
      >
        <h2 id={id}>{title}</h2>
        {children(() => setOpened(false))}
      </dialog>
    </>
  )
}
