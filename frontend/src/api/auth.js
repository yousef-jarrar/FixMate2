import { api, prepareCsrf } from './index'

export async function currentUser(signal) {
  const { data } = await api.get('/api/user', { signal })
  return data
}

export async function signIn(credentials) {
  await prepareCsrf()
  await api.post('/login', credentials)
}

export async function registerAccount(details) {
  await prepareCsrf()
  await api.post('/register', details)
}

export async function signOut() {
  await prepareCsrf()
  await api.post('/logout')
}
