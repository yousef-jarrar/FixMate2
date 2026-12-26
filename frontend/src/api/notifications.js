import { requestData, sendRequest } from './index'

export function notificationsUrl(admin) {
  return admin ? '/api/admin/notifications' : '/api/notifications'
}

export function getNotifications(admin, params, signal) {
  return requestData(notificationsUrl(admin), { params, signal })
}

export async function markNotificationsRead(selection, admin) {
  await sendRequest({ method: 'patch', url: notificationsUrl(admin), data: selection })
}
