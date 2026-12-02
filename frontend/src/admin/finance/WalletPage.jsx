import { useAdminLocale } from '../adminLocale'
import AdminListing from '../shared/AdminListing'
import WalletTable from './WalletTable'

export default function WalletPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  return (
    <AdminListing title={t('Wallet')} endpoint="/api/admin/wallet" onSessionExpired={onSessionExpired}>
      {({ data }) => <WalletTable rows={data.data} includeBookings />}
    </AdminListing>
  )
}
