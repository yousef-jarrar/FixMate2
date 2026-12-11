import { useAdminLocale } from '../adminLocale'
import AdminIconAction from '../shared/AdminIconAction'
import { useRef } from 'react'
import { bookingUrls } from '../../api/bookings'
import useAdminMutation from '../useAdminMutation'
import bookingsStyles from './bookings.module.css'

export default function BookingArchive({ bookingId, onArchived, onSessionExpired }) {
  const { t } = useAdminLocale()
  const dialog = useRef(null)
  const { run, pending, error, clearError } = useAdminMutation(onSessionExpired)

  async function archive() {
    const result = await run({
      method: 'delete',
      url: bookingUrls.adminBooking(bookingId),
      failureMessage: t('Could not archive the booking. Try again.'),
    })
    if (result.ok || result.status === 404) {
      dialog.current?.close()
      onArchived()
    }
  }

  return (
    <>
      <AdminIconAction icon="archive" label="Archive booking" danger onClick={() => {
        clearError()
        dialog.current.showModal()
      }} />
      <dialog
        ref={dialog}
        className={bookingsStyles['booking-archive-dialog']}
        aria-labelledby="booking-archive-title"
        aria-describedby="booking-archive-text"
        aria-busy={pending}
        onCancel={event => { if (pending) event.preventDefault() }}
      >
        <h2 id="booking-archive-title">{t('Archive booking #{id}?', { id: bookingId })}</h2>
        <p id="booking-archive-text">{t('It will move to Archived. Its payment and refund records will remain available.')}</p>
        {error && <p role="alert">{error}</p>}
        <div className={bookingsStyles['booking-archive-actions']}>
          <AdminIconAction icon="close" label="Cancel" disabled={pending} onClick={() => dialog.current.close()} />
          <AdminIconAction icon="archive" label={pending ? "Archiving." : "Confirm archive"} danger disabled={pending} onClick={archive} />
        </div>
      </dialog>
    </>
  )
}
