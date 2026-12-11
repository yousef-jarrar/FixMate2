import { requestData, sendRequest } from './index'

export function currentUser(signal) {
  return requestData('/api/user', { signal })
}

export async function signIn(credentials) {
  await sendRequest({ method: 'post', url: '/login', data: credentials })
}

export async function registerAccount(details) {
  await sendRequest({ method: 'post', url: '/register', data: details })
}

export async function signOut() {
  await sendRequest({ method: 'post', url: '/logout' })
}
