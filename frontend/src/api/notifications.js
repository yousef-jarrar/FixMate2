import { requestData, sendRequest } from './index'

export const notificationsUrl = '/api/notifications'

export function getNotifications() {
  return requestData(notificationsUrl)
}

export async function markNotificationsRead(through) {
  await sendRequest({ method: 'patch', url: notificationsUrl, data: { through } })
}
