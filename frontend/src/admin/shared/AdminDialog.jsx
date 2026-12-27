import { useEffect, useId, useRef, useState } from 'react'
import AdminIconAction from './AdminIconAction'
import recordsStyles from './records.module.css'

export default function AdminDialog({ label, title, icon = 'view', showLabel, danger, pending, onOpen, children }) {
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
      <AdminIconAction showLabel={showLabel} icon={icon} label={label} danger={danger} onClick={open} aria-haspopup="dialog" />
      <dialog
        className={recordsStyles['admin-record-dialog']}
        data-drawer={icon === 'view' || icon === 'more'}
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
