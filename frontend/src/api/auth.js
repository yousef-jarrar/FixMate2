import { requestData, sendRequest } from './index'

export function currentUser(admin, signal) {
  return requestData(admin ? '/api/admin/session' : '/api/user', { signal })
}

export async function signIn(credentials, { admin = false } = {}) {
  await sendRequest({ method: 'post', url: admin ? '/admin/login' : '/login', data: credentials })
}

export async function registerAccount(details) {
  await sendRequest({ method: 'post', url: '/register', data: details })
}

export async function signOut(admin) {
  await sendRequest({ method: 'post', url: admin ? '/admin/logout' : '/logout' })
}
