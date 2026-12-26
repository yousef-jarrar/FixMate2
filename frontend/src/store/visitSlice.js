import { createSlice } from '@reduxjs/toolkit'

const visitSlice = createSlice({
  name: 'visit',
  initialState: { selected: null },
  reducers: {
    visitSelected(state, { payload }) {
      state.selected = payload
    },
    visitCleared(state) {
      state.selected = null
    },
  },
})

export const { visitSelected, visitCleared } = visitSlice.actions
export default visitSlice.reducer
