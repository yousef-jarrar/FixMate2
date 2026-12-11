import { api } from './index'

export function downloadDocument(url) {
  return api.get(url, { responseType: 'blob' })
}
