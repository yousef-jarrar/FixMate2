import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { store } from './store/store'
import './index.css'
import './shared/tekram-palette.css'
import App from './App.jsx'
import AuthProvider from './AuthProvider.jsx'
import SiteLanguageProvider from './shared/SiteLanguageProvider.jsx'

const backendUrl = import.meta.env.VITE_BACKEND_URL
const backendUsesLoopbackIp = !backendUrl || /^https?:\/\/127\.0\.0\.1(?=[:/]|$)/i.test(backendUrl)

if (import.meta.env.DEV && backendUsesLoopbackIp && window.location.hostname === 'localhost') {
  // Use the same host as the default Laravel API for Sanctum's session cookies.
  const address = new URL(window.location.href)
  address.hostname = '127.0.0.1'
  window.location.replace(address)
} else {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <Provider store={store}>
        <BrowserRouter>
          <AuthProvider>
            <SiteLanguageProvider><App /></SiteLanguageProvider>
          </AuthProvider>
        </BrowserRouter>
      </Provider>
    </StrictMode>,
  )
}
