import { profileUrls } from '../api/profiles'
import useAdminQuery from '../admin/useAdminQuery'
import useAuth from '../useAuth'

export default function useVendorProfile() {
  const auth = useAuth()
  const query = useAdminQuery(profileUrls.technician, auth.expireSession)
  return { ...auth, query }
}
