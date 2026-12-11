import { useAdminLocale } from '../adminLocale'
import AdminListing from '../shared/AdminListing'
import WalletTable from './WalletTable'
import { amount } from '../shared/adminDisplay'
import adminStyles from '../admin.module.css'
import recordsStyles from '../shared/records.module.css'

export default function WalletPage({ onSessionExpired }) {
  const { t } = useAdminLocale()
  return (
    <AdminListing title={t('Wallet')} endpoint="/api/admin/wallet" onSessionExpired={onSessionExpired}>
      {({ data }) => <>
        <div className={recordsStyles['admin-record-summary']} aria-label={t('Demo earnings')}>
          <div className={adminStyles['dashboard-panel']} data-dashboard-panel=""><span>{t('Completed service value')}</span><strong>{amount(data.demo_earnings.gross)}</strong></div>
          <div className={adminStyles['dashboard-panel']} data-dashboard-panel=""><span>{t('Technician earnings')}</span><strong>{amount(data.demo_earnings.vendor)}</strong></div>
          <div className={adminStyles['dashboard-panel']} data-dashboard-panel=""><span>{t('Platform demo commission')} ({data.demo_earnings.commission_percent}%)</span><strong>{amount(data.demo_earnings.platform)}</strong></div>
        </div>
        <WalletTable rows={data.data} includeBookings />
      </>}
    </AdminListing>
  )
}
