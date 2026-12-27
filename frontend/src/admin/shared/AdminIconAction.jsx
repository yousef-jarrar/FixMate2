import { Link } from 'react-router-dom'
import AdminIcon from './AdminIcon'
import { useAdminLocale } from '../adminLocale'
import adminStyles from '../admin.module.css'
import bookingsStyles from '../bookings/bookings.module.css'
import dashboardStyles from '../dashboard.module.css'
import recordsStyles from './records.module.css'
import bookingActionsStyles from '../../shared/booking-actions.module.css'
import siteStyles from '../../site/site.module.css'
import vendorAvailabilityStyles from '../../vendor/vendor-availability.module.css'
import vendorOverviewStyles from '../../vendor/vendor-overview.module.css'
import vendorServicesStyles from '../../vendor/vendor-services.module.css'

export default function AdminIconAction({ icon, label, to, danger, directional, showLabel, type = 'button', className, ...props }) {
  const { t } = useAdminLocale()
  const name = t(label)
  const attributes = {
    ...props,
    className: [`${adminStyles['admin-icon-button']} ${bookingsStyles['admin-icon-button']} ${dashboardStyles['admin-icon-button']} ${recordsStyles['admin-icon-button']} ${bookingActionsStyles['admin-icon-button']} ${siteStyles['admin-icon-button']} ${vendorAvailabilityStyles['admin-icon-button']} ${vendorOverviewStyles['admin-icon-button']} ${vendorServicesStyles['admin-icon-button']}`, className].filter(Boolean).join(' '),
    'aria-label': name,
    title: name,
    'data-action-icon': icon,
    'data-danger': danger || undefined,
    'data-directional': directional || undefined,
  }
  const content = <><AdminIcon name={icon} />{showLabel && <span>{name}</span>}</>

  return to !== undefined
    ? <Link {...attributes} to={to}>{content}</Link>
    : <button {...attributes} type={type}>{content}</button>
}
