import AdminIcon from '../admin/shared/AdminIcon'
import styles from './booking-actions.module.css'

export default function BookingCallLink({ phone, label }) {
  if (typeof phone !== 'string' || !/^\+?[0-9]{7,15}$/.test(phone)) return null

  return <a className={styles['booking-call']} href={'tel:' + phone}>
    <AdminIcon name="phone" size={17} />
    {label}
  </a>
}
