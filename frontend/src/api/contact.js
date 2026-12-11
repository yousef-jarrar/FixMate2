import { sendRequest } from './index'

export async function sendContactMessage(message) {
  await sendRequest({ method: 'post', url: '/api/site/contact', data: message })
}
