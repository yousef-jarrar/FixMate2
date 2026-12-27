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

function stripePath(bookingId) {
  return '/api/customer/bookings/' + encodeURIComponent(bookingId) + '/stripe'
}

export async function preparePayment(bookingId, phase, amount, signal) {
  const { data } = await sendRequest({ method: 'post', url: stripePath(bookingId), data: { phase, amount }, signal })
  return data
}

export async function confirmPayment(bookingId, intent) {
  const { data } = await sendRequest({ method: 'post', url: stripePath(bookingId) + '/confirm', data: { intent } })
  return data.status === 'paid'
}
