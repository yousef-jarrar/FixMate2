import { api, prepareCsrf } from './index'

const customerBookings = '/api/customer/bookings'
const adminBookings = '/api/admin/bookings'
const quickRepair = '/api/customer/dispatch'
const customerBooking = id => customerBookings + '/' + encodeURIComponent(id)
const customerOffer = id => '/api/customer/offers/' + encodeURIComponent(id)

export const bookingUrls = {
  customerBookings,
  customerBookingQuery: id => customerBookings + '?' + new URLSearchParams({ booking: id }),
  customerOffer,
  publicOffer: id => '/api/site/offers/' + encodeURIComponent(id),
  availability: (offerId, date) => customerOffer(offerId) + '/availability?' + new URLSearchParams({ date }),
  replacement: id => customerBooking(id) + '/replacement',
  quickRepair,
  vendorBookings: '/api/vendor/bookings',
  vendorDispatch: '/api/vendor/dispatch',
  adminBookings,
  adminBooking: id => adminBookings + '/' + encodeURIComponent(id),
}

export async function requestBooking(offerId, details) {
  await prepareCsrf()
  await api.post(customerOffer(offerId) + '/bookings', details)
}

export async function changeBooking(bookingId, action, details) {
  await prepareCsrf()
  await api.post(customerBooking(bookingId) + '/' + action, details)
}

export async function draftReplacementSummary(bookingId) {
  await prepareCsrf()
  const { data } = await api.post(bookingUrls.replacement(bookingId) + '/summary')
  return data.data
}

export async function requestReplacement(bookingId, details) {
  await prepareCsrf()
  const { data } = await api.post(bookingUrls.replacement(bookingId), details)
  return data.data
}

export async function requestQuickRepair(details) {
  await prepareCsrf()
  const { data } = await api.post(quickRepair, details)
  return data
}

export async function removeQuickRepair(id) {
  await prepareCsrf()
  await api.delete(quickRepair + '/' + encodeURIComponent(id))
}
