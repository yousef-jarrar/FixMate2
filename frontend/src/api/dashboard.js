import { requestData } from './index'

export function getDashboardActivity(type, page) {
  return requestData(`/api/admin/dashboard/activity/${type}?page=${page}`)
}
