import AdminListing from '../shared/AdminListing'
import WalletTable from './WalletTable'

export default function WalletPage({ onSessionExpired }) {
  return (
    <AdminListing title="Wallet" endpoint="/api/admin/wallet" onSessionExpired={onSessionExpired}>
      {({ data }) => <WalletTable rows={data.data} includeBookings />}
    </AdminListing>
  )
}
