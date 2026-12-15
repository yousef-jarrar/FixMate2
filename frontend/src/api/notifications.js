import { requestData, sendRequest } from './index'

export function notificationsUrl(admin) {
  return admin ? '/api/admin/notifications' : '/api/notifications'
}

export function getNotifications(admin) {
  return requestData(notificationsUrl(admin))
}

export async function markNotificationsRead(through, admin) {
  await sendRequest({ method: 'patch', url: notificationsUrl(admin), data: { through } })
}
