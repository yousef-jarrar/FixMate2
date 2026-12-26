import { useDispatch, useSelector } from 'react-redux'
import { savePreference } from '../store/preferencesSlice'

export default function useTheme(name) {
  const theme = useSelector(state => state.preferences[name])
  const dispatch = useDispatch()

  function toggleTheme() {
    dispatch(savePreference(name, theme === 'dark' ? 'light' : 'dark'))
  }

  return [theme, toggleTheme]
}
