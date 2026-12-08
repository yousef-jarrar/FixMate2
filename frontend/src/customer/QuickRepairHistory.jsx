import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import AdminIcon from '../admin/shared/AdminIcon'
import { bookingAlert } from '../shared/bookingDialogs'
import RecordPagination from '../shared/RecordPagination'
import useSiteLanguage from '../shared/useSiteLanguage'
import useAuth from '../useAuth'
import CustomerBookingActions from './CustomerBookingActions'
import CustomerQueryState from './CustomerQueryState'

export default function QuickRepairHistory({ history, onPageChange, money, clock }) {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const [removing, setRemoving] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const page = history.latestData
  const refresh = history.retry

  async function remove(item) {
    setRemoving(item.id)
    setFeedback(null)

    try {
      const { isConfirmed } = await bookingAlert({
        titleText: t('Delete expired request?'),
        text: t('This request will be removed from your quick repair history.'),
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: t('Delete request'),
        cancelButtonText: t('Cancel'),
        confirmButtonColor: '#ab3737',
        focusCancel: true,
      })
      if (!isConfirmed) return

      await api.get('/sanctum/csrf-cookie')
      await api.delete('/api/customer/dispatch/' + item.id)
      if (page.current_page > 1 && page.data.length === 1) onPageChange(page.current_page - 1)
      else refresh()
      setFeedback({ message: 'Expired request deleted.', error: false })
    } catch (failure) {
      const response = failure.response
      if ([401, 419].includes(response?.status)) expireSession()
      else {
        setFeedback({ message: response?.data?.message || 'Could not delete the request.', error: true })
        if ([404, 409].includes(response?.status)) refresh()
      }
    } finally {
      setRemoving(null)
    }
  }

  return <section className="quick-card quick-history" id="quick-history">
    <div className="site-section-heading">
      <h2>{t('Quick repair requests')}</h2>
      <button className="quick-secondary" type="button" onClick={refresh} disabled={history.status === 'loading'}>
        <AdminIcon name="retry" size={17} />{t('Refresh')}
      </button>
    </div>
    {feedback && <p className={feedback.error ? 'quick-alert' : 'quick-success'} role={feedback.error ? 'alert' : 'status'}>{t(feedback.message)}</p>}
    {(history.status !== 'loading' || !page) && <CustomerQueryState query={history} loading="Loading requests." error="Could not load your requests." />}
    {page && (page.data.length > 0 ? <ul className="quick-history-list">
      {page.data.map(item => {
        const status = item.booking_id ? 'booked' : item.expired ? 'expired' : 'pending'
        return <li className="quick-history-item" key={item.id}>
          <div className="quick-history-item-head">
            <span className="quick-history-icon"><AdminIcon name="tool" size={20} /></span>
            <div>
              <h3><bdi>{item.service?.name ?? t('Quick repair')}</bdi></h3>
              <p><bdi>#{item.id}</bdi> · <bdi>{item.area}</bdi></p>
            </div>
            <span className="quick-status" data-status={status}>
              <AdminIcon name={status === 'booked' ? 'check' : status === 'expired' ? 'close' : 'bookings'} size={14} />
              {t(status === 'booked' ? 'Booking created' : status === 'expired' ? 'Expired' : 'Waiting for a technician')}
            </span>
          </div>
          <div className="quick-history-item-details">
            {Number(item.rapid_fee) > 0 && <span>{t('Quick repair fee')} <strong><bdi>{money.format(item.rapid_fee)}</bdi></strong></span>}
            {status === 'pending' && <span>{t('Respond by')} <strong><bdi>{clock.format(new Date(item.expires_at))}</bdi></strong></span>}
          </div>
          {status === 'booked' && <div className="quick-history-item-actions">
            {item.booking && <CustomerBookingActions booking={item.booking} onChanged={refresh} fromNotification />}
            <Link className="site-text-link" to={'/profile/bookings?booking=' + item.booking_id}>
              {t('View booking')} <bdi>#{item.booking_id}</bdi>
            </Link>
          </div>}
          {status === 'expired' && <div className="quick-history-item-actions">
            <button className="quick-history-delete" type="button" disabled={removing !== null || history.status === 'loading'} onClick={() => remove(item)}>
              <AdminIcon name="delete" size={17} />{t(removing === item.id ? 'Deleting request…' : 'Delete request')}
            </button>
          </div>}
        </li>
      })}
    </ul> : <p className="quick-history-empty">{t('No quick requests yet.')}</p>)}
    {page?.last_page > 1 && <RecordPagination pagination={page} label="Quick repair pages" onPageChange={onPageChange} />}
  </section>
}
