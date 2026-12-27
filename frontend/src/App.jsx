import { lazy, Suspense } from 'react'
import Experience from './shared/Experience'
import AppRoutes from './AppRoutes.jsx'

const SupportWidget = lazy(() => import('./shared/SupportWidget'))

export default function App() {
  return <><AppRoutes /><Experience /><Suspense fallback={null}><SupportWidget /></Suspense></>
}
