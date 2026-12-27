import { RepairSteps } from './QuickRepairSteps'
import EmptyIllustration from '../shared/EmptyIllustration'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { removeQuickRepair } from '../api/bookings'
import AdminIcon from '../admin/shared/AdminIcon'
import { bookingAlert } from '../shared/bookingDialogs'
import RecordPagination from '../shared/RecordPagination'
import useSiteLanguage from '../shared/useSiteLanguage'
import useAuth from '../useAuth'
import CustomerBookingActions from './CustomerBookingActions'
import CustomerQueryState from './CustomerQueryState'
import quickRepairStyles from './quick-repair.module.css'
import homeMaintenanceHouseStyles from '../site/home-maintenance-house.module.css'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'

export function QuickRepairAlternatives({ offerId, serviceId, visit }) {
  const { t } = useSiteLanguage()
  const search = new URLSearchParams({ exclude: offerId })
  if (serviceId) search.set('service', serviceId)
  return <div className={quickRepairStyles['quick-history-item-actions']}>
    <Link className={siteStyles['site-button']} data-site-button="" to={'/services/' + offerId + '/book'}>{t('Book a regular visit with this technician')}</Link>
    <Link className={siteStyles['site-text-link']} to={'/nearby?' + search} state={visit}>{t('Find another technician')}</Link>
  </div>
}

export default function QuickRepairHistory({ history, onPageChange, money, clock }) {
  const { t, language } = useSiteLanguage()
  const { expireSession } = useAuth()
  const [removing, setRemoving] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const page = history.latestData
  const refresh = history.retry

  async function remove(item, status) {
    const expected = ['pending', 'booked'].includes(status) ? status : 'closed'
    const explanation = {
      pending: 'This will stop the search and remove the request from your history.',
      booked: 'Only the request will be removed from your history. Your booking and payments will stay in My bookings.',
      closed: 'This request will be removed from your quick repair history.',
    }
    setRemoving(item.id)
    setFeedback(null)

    try {
      const { isConfirmed } = await bookingAlert({
        titleText: t('Delete request?') + ' #' + item.id,
        text: t(explanation[expected]),
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: t(expected === 'pending' ? 'Stop and delete' : 'Delete request'),
        cancelButtonText: t('Cancel'),
        confirmButtonColor: '#ab3737',
        focusCancel: true,
      })
      if (!isConfirmed) return

      await removeQuickRepair(item.id, expected)
      if (page.current_page > 1 && page.data.length === 1) onPageChange(page.current_page - 1)
      else refresh()
      setFeedback({ message: 'Request removed from history.', error: false })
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

  return <section className={`${quickRepairStyles['quick-card']} ${quickRepairStyles['quick-history']}`} id="quick-history">
    <div className={`${quickRepairStyles['site-section-heading']} ${homeMaintenanceHouseStyles['site-section-heading']} ${siteStyles['site-section-heading']}`}>
      <h2>{t('Quick repair requests')}</h2>
      <button className={quickRepairStyles['quick-secondary']} type="button" onClick={refresh} disabled={history.status === 'loading'}>
        <AdminIcon name="retry" size={17} />{t('Refresh')}
      </button>
    </div>
    {feedback && <p className={feedback.error ? quickRepairStyles['quick-alert'] : quickRepairStyles['quick-success']} role={feedback.error ? 'alert' : 'status'}>{t(feedback.message)}</p>}
    {(history.status !== 'loading' || !page) && <CustomerQueryState query={history} loading="Loading requests." error="Could not load your requests." />}
    {page && (page.data.length > 0 ? <ul className={quickRepairStyles['quick-history-list']}>
      {page.data.map(item => {
        const status = item.booking_id ? 'booked' : item.cancelled_at ? 'cancelled' : item.declined_at ? 'declined' : item.expired ? 'expired' : 'pending'
        return <li data-accepted={status === 'booked'} className={quickRepairStyles['quick-history-item']} key={item.id}>
          <div className={quickRepairStyles['quick-history-item-head']}>
            <span className={quickRepairStyles['quick-history-icon']}><AdminIcon name="tool" size={20} /></span>
            <div>
              <h3><bdi>{item.service?.name ?? t('Quick repair')}</bdi></h3>
              <p><bdi>#{item.id}</bdi> · <bdi>{item.area}</bdi></p>
            </div>
            <span className={quickRepairStyles['quick-status']} data-status={status}>
              <AdminIcon name={status === 'booked' ? 'check' : status === 'expired' || status === 'cancelled' ? 'close' : 'bookings'} size={14} />
              {t(status === 'booked' ? 'Booking created' : status === 'cancelled' ? 'Search stopped' : status === 'declined' ? 'Technician declined' : status === 'expired' ? 'Expired' : 'Waiting for a technician')}
            </span>
          </div>
          <details className={quickRepairStyles.more}>
            <summary>{language === 'ar' ? 'تفاصيل الطلب' : 'Request details'}</summary>
            {(status === 'pending' || (item.booking && !['expired', 'cancelled', 'rejected', 'refunded'].includes(item.booking.status))) &&
              <RepairSteps booking={item.booking} />}
            <div className={quickRepairStyles['quick-history-item-details']}>
            <span>{t('Quick repair fee')} <strong><bdi>{money.format(item.rapid_fee ?? 0)}</bdi></strong></span>
            {status === 'pending' && <span>{t('Respond by')} <strong><bdi>{clock.format(new Date(item.expires_at))}</bdi></strong></span>}
          </div>
          </details>
          {status === 'booked' && <div className={quickRepairStyles['quick-history-item-actions']}>
            {item.booking && <CustomerBookingActions booking={item.booking} onChanged={refresh} fromNotification />}
            <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to={'/profile/bookings?booking=' + item.booking_id}>
              {t('View booking')} <bdi>#{item.booking_id}</bdi>
            </Link>
          </div>}
          {item.target_offer_id && (status === 'expired' || status === 'declined') &&
            <QuickRepairAlternatives offerId={item.target_offer_id} serviceId={item.service_id} visit={{ area: item.area }} />}
          <div className={quickRepairStyles['quick-history-item-actions']}>
            <button className={quickRepairStyles['quick-history-delete']} type="button" disabled={removing !== null || history.status === 'loading'} onClick={() => remove(item, status)}>
              <AdminIcon name="delete" size={17} />{t(removing === item.id ? 'Deleting request…' : 'Delete request')}
            </button>
          </div>
        </li>
      })}
    </ul> : <p className={quickRepairStyles['quick-history-empty']} ><EmptyIllustration />{t('No quick requests yet.')}</p>)}
    {page?.last_page > 1 && <RecordPagination pagination={page} label="Quick repair pages" onPageChange={onPageChange} />}
  </section>
}
