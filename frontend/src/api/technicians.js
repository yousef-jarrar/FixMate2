import { requestData, sendRequest } from './index'

const applicationUrl = '/api/technician-application'
export const coverageUrl = '/api/vendor/coverage'

export async function getTechnicianApplication(signal) {
  const data = await requestData(applicationUrl, { signal })
  return data.data
}

export async function submitTechnicianApplication(fields) {
  const { data } = await sendRequest({ method: 'post', url: applicationUrl, data: fields })
  return data.data
}

export async function saveCoverage(details) {
  await sendRequest({ method: 'put', url: coverageUrl, data: details })
}
