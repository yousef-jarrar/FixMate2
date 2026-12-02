import axios from 'axios'

const backend = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'

export const api = axios.create({
  baseURL: backend,
  headers: { Accept: 'application/json' },
  withCredentials: true,
  withXSRFToken: true,
})

