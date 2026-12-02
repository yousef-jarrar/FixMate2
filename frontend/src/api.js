import axios from 'axios'
import { getAdminLanguage } from './admin/adminLocale'

const backend = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'

export const api = axios.create({
  baseURL: backend,
  headers: { Accept: 'application/json' },
  withCredentials: true,
  withXSRFToken: true,
})

api.interceptors.request.use(request => {
  if (request.url?.startsWith('/api/admin/')) {
    request.headers.set('Accept-Language', getAdminLanguage())
  }
  return request
})

