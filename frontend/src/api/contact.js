import { requestData, sendRequest } from './index'

export async function sendContactMessage(message) {
  const { data } = await sendRequest({ method: 'post', url: '/api/site/contact', data: message })
  return data
}

function messagesPath(admin, id) {
  if (!admin && /^booking-\d+$/.test(id)) return '/api/messages/booking/' + id.slice(8)
  return (admin ? '/api/admin/messages' : '/api/messages') + (id ? '/' + encodeURIComponent(id) : '')
}

export function getMessages({ admin, recordId, page, channel }, signal) {
  return requestData(messagesPath(admin, recordId), { signal, params: { page, channel } })
}

export async function requestSupport({ recordId, message, locale, handoff }) {
  const url = handoff ? messagesPath(false, recordId) + '/handoff'
    : '/api/messages/assistant' + (recordId ? '/' + encodeURIComponent(recordId) : '')
  const { data } = await sendRequest({ method: 'post', url, data: handoff ? {} : { message, locale } })
  return data
}

export async function sendReply({ admin, recordId, message, assistant, locale }) {
  if (assistant) return requestSupport({ recordId, message, locale })
  await sendRequest({ method: 'post', url: messagesPath(admin, recordId) + '/replies', data: { message } })
  return true
}

export function searchTechnicians(q, signal) {
  return requestData('/api/admin/messages/technicians', { signal, params: { q } })
}

export async function messageTechnician(message) {
  const { data } = await sendRequest({ method: 'post', url: '/api/admin/messages', data: message })
  return data
}
