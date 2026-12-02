import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

export default function useAuth() {
  const session = useContext(AuthContext)

  if (!session) throw new Error('useAuth must be used within AuthProvider')

  return session
}
