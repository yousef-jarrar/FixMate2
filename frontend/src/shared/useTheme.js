import { useDispatch, useSelector } from 'react-redux'
import { savePreference } from '../store/preferencesSlice'

export default function useTheme(name) {
  const theme = useSelector(state => state.preferences[name])
  const dispatch = useDispatch()

  function toggleTheme(event) {
    const change = () => dispatch(savePreference(name, theme === 'dark' ? 'light' : 'dark'))
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change()
    const box = event?.currentTarget?.getBoundingClientRect()
    const x = box ? box.left + box.width / 2 : innerWidth / 2
    const y = box ? box.top + box.height / 2 : innerHeight / 2
    const root = document.documentElement
    root.dataset.themeChange = ''
    root.style.setProperty('--origin', x + 'px ' + y + 'px')
    const transition = document.startViewTransition(() => { change() })
    transition.finished.finally(() => {
      delete root.dataset.themeChange
      root.style.removeProperty('--origin')
    })
  }

  return [theme, toggleTheme]
}
