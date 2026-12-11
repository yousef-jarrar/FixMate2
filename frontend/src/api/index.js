import axios from 'axios'
import { getAdminLanguage } from '../admin/adminLocale'

const backend = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'

export const api = axios.create({
  baseURL: backend,
  headers: { Accept: 'application/json' },
  withCredentials: true,
  withXSRFToken: true,
})

export async function requestData(url, config) {
  const { data } = await api.get(url, config)
  return data
}

export async function sendRequest(config) {
  await api.get('/sanctum/csrf-cookie', { signal: config.signal })
  return api.request(config)
}

api.interceptors.request.use(request => {
  request.headers.set('Accept-Language', getAdminLanguage())
  return request
})
