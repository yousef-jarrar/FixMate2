import AdminIcon from '../admin/shared/AdminIcon'
import './booking-notice.css'

export default function BookingNotice({ id, title, children }) {
  return <div className="booking-notice" id={id}>
    <span className="booking-notice-icon"><AdminIcon name="info" size={18} /></span>
    <div className="booking-notice-copy">
      {title && <strong>{title}</strong>}
      {children}
    </div>
  </div>
}
