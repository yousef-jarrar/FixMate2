import { sendRequest } from './index'

export const favoritesUrl = '/api/customer/favorites'

export async function setFavorite(offerId, saved) {
  await sendRequest({ method: 'put', url: favoritesUrl + '/' + offerId, data: { saved } })
}
