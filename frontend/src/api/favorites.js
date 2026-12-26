import { requestData, sendRequest } from './index'

export const favoritesUrl = '/api/customer/favorites'

export function getFavorites(page, signal) {
  return requestData(favoritesUrl, { params: { page }, signal })
}

export async function setFavorite(offerId, saved) {
  await sendRequest({ method: 'put', url: favoritesUrl + '/' + offerId, data: { saved } })
}
