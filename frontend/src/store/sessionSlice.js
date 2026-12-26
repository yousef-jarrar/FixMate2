import { createSlice } from '@reduxjs/toolkit'

function initialSession() {
  return { user: null, checking: true, busy: false, error: '', sessionAvailable: true }
}

const sessionSlice = createSlice({
  name: 'sessions',
  initialState: { admin: initialSession(), public: initialSession() },
  reducers: {
    checkStarted(state, { payload: scope }) {
      state[scope] = initialSession()
    },
    sessionChanged(state, { payload: { scope, changes } }) {
      Object.assign(state[scope], changes)
    },
    userUpdated(state, { payload: { scope, fields } }) {
      if (state[scope].user) Object.assign(state[scope].user, fields)
    },
  },
})

export function sessionScope(pathname) {
  return /^\/admin(?:\/|$)/i.test(pathname) ? 'admin' : 'public'
}

export const { checkStarted, sessionChanged, userUpdated } = sessionSlice.actions
export default sessionSlice.reducer
