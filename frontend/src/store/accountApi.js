import { getMessages, requestSupport, sendReply } from '../api/contact'
import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react'
import { createSlice } from '@reduxjs/toolkit'
import { getFavorites, setFavorite } from '../api/favorites'
import { getNotifications, markNotificationsRead } from '../api/notifications'

async function runRequest(request) {
  try {
    return { data: await request() }
  } catch (failure) {
    return { error: { status: failure.response?.status ?? 'NETWORK_ERROR' } }
  }
}

function accountTag(type, account) {
  return { type, id: account }
}

export const accountApi = createApi({
  reducerPath: 'accountApi',
  baseQuery: fakeBaseQuery(),
  tagTypes: ['Favorites', 'Notifications', 'Messages'],
  endpoints: build => ({
    messages: build.query({
      queryFn: (args, { signal }) => runRequest(() => getMessages(args, signal)),
      providesTags: (_, __, args) => [accountTag('Messages', args.account)],
      keepUnusedDataFor: 0,
    }),
    support: build.mutation({
      queryFn: args => runRequest(() => requestSupport(args)),
      invalidatesTags: (result, _, args) => result ? [accountTag('Messages', args.account)] : [],
    }),
    reply: build.mutation({
      queryFn: args => runRequest(() => sendReply(args)),
      invalidatesTags: (result, _, args) => result ? [accountTag('Messages', args.account)] : [],
    }),
    favorites: build.query({
      queryFn: ({ page }, { signal }) => runRequest(() => getFavorites(page, signal)),
      providesTags: (_, __, args) => [accountTag('Favorites', args.account)],
    }),
    changeFavorite: build.mutation({
      queryFn: ({ offerId, saved }) => runRequest(async () => {
        await setFavorite(offerId, saved)
        return { offerId, saved }
      }),
      invalidatesTags: (result, _, args) => result ? [accountTag('Favorites', args.account)] : [],
    }),
    notifications: build.query({
      queryFn: ({ admin, params }, { signal }) => runRequest(() => getNotifications(admin, params, signal)),
      providesTags: (_, __, args) => [accountTag('Notifications', args.account)],
    }),
    readNotifications: build.mutation({
      queryFn: ({ through, notification, admin }) => runRequest(async () => {
        await markNotificationsRead(notification ? { notification } : { through }, admin)
        return true
      }),
      invalidatesTags: (result, _, args) => result ? [accountTag('Notifications', args.account)] : [],
    }),
  }),
})

const favoriteChanges = createSlice({
  name: 'favoriteChanges',
  initialState: {},
  reducers: {},
  extraReducers: builder => builder
    .addCase(accountApi.util.resetApiState, () => ({}))
    .addMatcher(accountApi.endpoints.changeFavorite.matchFulfilled, (state, action) => {
      const { account } = action.meta.arg.originalArgs
      const { offerId, saved } = action.payload
      state[account] ??= {}
      state[account][offerId] = saved
    }),
})

export function accountKey(user) {
  return user ? user.role + ':' + user.id : null
}

export const favoriteChangesReducer = favoriteChanges.reducer
export const { useFavoritesQuery, useChangeFavoriteMutation, useNotificationsQuery, useReadNotificationsMutation } = accountApi
