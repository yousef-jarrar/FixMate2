import siteStyles from '../site/site.module.css'
import AdminIcon from '../admin/shared/AdminIcon'
import bookingNoticeStyles from './booking-notice.module.css'

export default function BookingNotice({ id, title, children }) {
  return <div className={`${bookingNoticeStyles['booking-notice']} ${siteStyles['booking-notice']}`} id={id}>
    <span className={bookingNoticeStyles['booking-notice-icon']}><AdminIcon name="info" size={18} /></span>
    <div className={bookingNoticeStyles['booking-notice-copy']}>
      {title && <strong>{title}</strong>}
      {children}
    </div>
  </div>
}
