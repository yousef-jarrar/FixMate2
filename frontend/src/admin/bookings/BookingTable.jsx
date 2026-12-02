import { useAdminLocale } from '../adminLocale'
import AdminIconAction from '../shared/AdminIconAction'
import AdminTable from '../shared/AdminTable'
import { amount, label } from '../shared/adminDisplay'

export default function BookingTable({ bookings, listSearch }) {
  const { t } = useAdminLocale()
  return (
    <AdminTable label={t('Bookings table')} rows={bookings} emptyMessage={t('No bookings match the current view.')}
      columns={[
        [t('ID'), booking => `#${booking.id}`],
        [t('Service'), booking => <bdi className="bookings-cell-title">{booking.service_name}</bdi>],
        [t('Customer'), booking => <bdi>{booking.customer_name || '-'}</bdi>],
        [t('Technician'), booking => <bdi>{booking.technician_name || '-'}</bdi>],
        [t('Date and time'), booking => (
          <span className="bookings-nowrap">
            <bdi className="bookings-cell-title">{booking.booking_date || '-'}</bdi>
            {booking.start_time && booking.end_time && <small>{booking.start_time} &ndash; {booking.end_time}</small>}
          </span>
        )],
        [t('Price'), booking => <bdi className="bookings-nowrap">{amount(booking.original_price)}</bdi>],
        [t('Status'), booking => <span className="admin-status" data-status={booking.status}>{t(label(booking.status))}</span>],
        [t('Details'), booking => (
          <AdminIconAction icon="view" label="View booking"
            to={{ pathname: `/admin/bookings/${booking.id}`, search: listSearch }} />
        )],
      ]} />
  )
}
