import { sendRequest } from './index'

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
  await sendRequest({ method: 'post', url: customerOffer(offerId) + '/bookings', data: details })
}

export async function changeBooking(bookingId, action, details) {
  await sendRequest({ method: 'post', url: customerBooking(bookingId) + '/' + action, data: details })
}

export async function draftReplacementSummary(bookingId) {
  const { data } = await sendRequest({ method: 'post', url: bookingUrls.replacement(bookingId) + '/summary' })
  return data.data
}

export async function requestReplacement(bookingId, details) {
  const { data } = await sendRequest({ method: 'post', url: bookingUrls.replacement(bookingId), data: details })
  return data.data
}

export async function searchRepairLocation(area, street, signal) {
  const { data } = await sendRequest({ method: 'get', url: quickRepair + '/location', params: { area, street }, signal })
  return data.data
}

export async function requestQuickRepair(details) {
  const { data } = await sendRequest({ method: 'post', url: quickRepair, data: details })
  return data
}

export async function stopQuickRepair(id) {
  await sendRequest({ method: 'post', url: quickRepair + '/' + encodeURIComponent(id) + '/cancel' })
}

export async function removeQuickRepair(id, expected) {
  await sendRequest({ method: 'delete', url: quickRepair + '/' + encodeURIComponent(id), params: { expected } })
}
