import { useRef } from 'react'
import useAdminMutation from '../useAdminMutation'

export default function BookingArchive({ bookingId, onArchived, onSessionExpired }) {
  const dialog = useRef(null)
  const { run, pending, error, clearError } = useAdminMutation(onSessionExpired)

  async function archive() {
    const result = await run({
      method: 'delete',
      url: `/api/admin/bookings/${bookingId}`,
      failureMessage: 'Could not archive the booking. Try again.',
    })
    if (result.ok || result.status === 404) {
      dialog.current?.close()
      onArchived()
    }
  }

  return (
    <>
      <button type="button" className="booking-danger" onClick={() => {
        clearError()
        dialog.current.showModal()
      }}>
        Archive booking
      </button>
      <dialog
        ref={dialog}
        className="booking-archive-dialog"
        aria-labelledby="booking-archive-title"
        aria-describedby="booking-archive-text"
        aria-busy={pending}
        onCancel={event => { if (pending) event.preventDefault() }}
      >
        <h2 id="booking-archive-title">Archive booking #{bookingId}?</h2>
        <p id="booking-archive-text">It will move to Archived. Its payment and refund records will remain available.</p>
        {error && <p role="alert">{error}</p>}
        <div className="booking-archive-actions">
          <button type="button" disabled={pending} onClick={() => dialog.current.close()}>Cancel</button>
          <button type="button" className="booking-danger" disabled={pending} onClick={archive}>
            {pending ? 'Archiving…' : 'Confirm archive'}
          </button>
        </div>
      </dialog>
    </>
  )
}
