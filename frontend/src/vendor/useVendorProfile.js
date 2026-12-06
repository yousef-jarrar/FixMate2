import useAdminQuery from '../admin/useAdminQuery'
import useAuth from '../useAuth'

export default function useVendorProfile() {
  const auth = useAuth()
  const query = useAdminQuery('/api/vendor/profile', auth.expireSession)
  return { ...auth, query }
}
