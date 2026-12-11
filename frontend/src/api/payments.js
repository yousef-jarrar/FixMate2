import { sendRequest } from './index'

const adminPayments = '/api/admin/payments'
const adminRefunds = '/api/admin/refunds'

export const paymentUrls = {
  adminPayments,
  adminPayment: id => adminPayments + '/' + encodeURIComponent(id),
  adminRefunds,
  adminRefund: id => adminRefunds + '/' + encodeURIComponent(id),
  bookingSetting: setting => '/api/admin/booking-settings/' + encodeURIComponent(setting),
}

export async function checkoutBooking(bookingId, details) {
  await sendRequest({ method: 'post', url: '/api/customer/bookings/' + encodeURIComponent(bookingId) + '/checkout', data: details })
}
