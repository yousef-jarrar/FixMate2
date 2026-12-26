import { configureStore } from '@reduxjs/toolkit'
import sessions from './sessionSlice'
import preferences from './preferencesSlice'
import { accountApi, favoriteChangesReducer } from './accountApi'
import visit from './visitSlice'
import { setupListeners } from '@reduxjs/toolkit/query'

export const store = configureStore({
  reducer: { sessions, preferences, visit, favoriteChanges: favoriteChangesReducer, [accountApi.reducerPath]: accountApi.reducer },
  middleware: defaults => defaults().concat(accountApi.middleware),
  devTools: import.meta.env.DEV,
})

setupListeners(store.dispatch)
