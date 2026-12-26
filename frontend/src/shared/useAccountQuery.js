import { useEffect } from 'react'
import useAuth from '../useAuth'
import useSiteLanguage from './useSiteLanguage'
import { accountKey, useFavoritesQuery, useNotificationsQuery } from '../store/accountApi'

function useAccountQueryState(query, expireSession) {
  const status = query.error?.status
  useEffect(() => {
    if (status === 401 || status === 419) expireSession()
  }, [status, expireSession])

  return {
    ...query,
    data: query.currentData,
    status: query.isError ? 'error' : query.currentData ? 'ready' : query.isFetching ? 'loading' : 'idle',
    retry: query.refetch,
  }
}

export function useFavoriteList(page = '1') {
  const { user, expireSession } = useAuth()
  const { language } = useSiteLanguage()
  const query = useFavoritesQuery({ account: accountKey(user), language, page }, { skip: user?.role !== 'customer' })
  return useAccountQueryState(query, expireSession)
}

export function useNotificationList(params, pollingInterval = 0) {
  const { user, expireSession } = useAuth()
  const { language } = useSiteLanguage()
  const query = useNotificationsQuery({ account: accountKey(user), language, admin: user?.role === 'admin', params }, {
    skip: !user, pollingInterval, refetchOnFocus: true, refetchOnMountOrArgChange: true,
  })
  return useAccountQueryState(query, expireSession)
}
