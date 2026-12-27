import { requestData, sendRequest } from './index'

export const profileUrls = {
  overview: '/api/customer/profile/overview',
  customer: '/api/customer/profile',
  technician: '/api/vendor/profile',
}

export async function saveCustomerProfile(fields) {
  const { data } = await sendRequest({ method: 'post', url: profileUrls.customer, data: fields })
  return data?.data
}

export async function saveTechnicianProfile(fields) {
  const { data } = await sendRequest({ method: 'post', url: profileUrls.technician, data: fields })
  return data?.data
}

export async function getTechnicianProfile() {
  const data = await requestData(profileUrls.technician)
  return data?.data
}

export function changeCustomerPassword(data) {
  return sendRequest({ method: 'put', url: '/api/customer/profile/password', data })
}
