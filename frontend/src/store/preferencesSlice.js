import { createSlice } from '@reduxjs/toolkit'

const keys = {
  language: 'fixmate-site-language',
  siteTheme: 'fixmate-home-theme',
  dashboardTheme: 'fixmate-admin-theme',
}

export function getSavedLanguage() {
  return localStorage.getItem(keys.language) === 'en' ? 'en' : 'ar'
}

function loadPreferences() {
  return {
    language: getSavedLanguage(),
    siteTheme: localStorage.getItem(keys.siteTheme) === 'dark' ? 'dark' : 'light',
    dashboardTheme: localStorage.getItem(keys.dashboardTheme) === 'dark' ? 'dark' : 'light',
  }
}

const preferencesSlice = createSlice({
  name: 'preferences',
  initialState: loadPreferences,
  reducers: {
    preferenceChanged(state, { payload: { name, value } }) {
      state[name] = value
    },
  },
})

export function savePreference(name, value) {
  return dispatch => {
    localStorage.setItem(keys[name], value)
    dispatch(preferencesSlice.actions.preferenceChanged({ name, value }))
  }
}

export default preferencesSlice.reducer
