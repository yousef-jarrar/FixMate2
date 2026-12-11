import { sendRequest } from './index'

export const vendorServicesUrl = '/api/vendor/services'
const suggestionsUrl = vendorServicesUrl + '/suggestions'

export async function saveVendorOffer(fields, { offerId, serviceId, suggestion }) {
  const collection = suggestion ? suggestionsUrl : vendorServicesUrl
  if (offerId != null) fields.set('_method', 'PATCH')
  else if (!suggestion) fields.set('service_id', serviceId)

  const url = offerId == null ? collection : collection + '/' + offerId
  await sendRequest({ method: 'post', url, data: fields })
}

export async function archiveVendorOffer(offerId) {
  await sendRequest({ method: 'delete', url: vendorServicesUrl + '/' + offerId })
}
