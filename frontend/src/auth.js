import { api } from './api'

export async function currentUser(signal) {
  const { data } = await api.get('/api/user', { signal })
  return data
}

export async function signIn(credentials) {
  await api.get('/sanctum/csrf-cookie')
  await api.post('/login', credentials)
}

export async function registerAccount(details) {
  await api.get('/sanctum/csrf-cookie')
  await api.post('/register', details)
}

export async function signOut() {
  await api.get('/sanctum/csrf-cookie')
  await api.post('/logout')
}
