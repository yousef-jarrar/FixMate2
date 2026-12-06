import useSiteLanguage from '../shared/useSiteLanguage'
import { label } from '../admin/shared/adminDisplay'
import useVendorRecords from './useVendorRecords'
import VendorRecords from './VendorRecords'

const columns = (t, money) => [
  ['Booking', entry => <strong>{entry.service_name || 'Booking #' + entry.booking_id}</strong>],
  ['Type', entry => t(entry.is_service_payout ? 'Service earnings' : label(entry.transaction_type))],
  ['Service price', entry => entry.service_total == null ? '—' : <bdi>{money.format(entry.service_total)}</bdi>],
  ['Platform commission', entry => entry.platform_commission == null ? '—' : <bdi>{money.format(entry.platform_commission)}</bdi>],
  ['Wallet credit', entry => <strong><bdi>{money.format(entry.amount)}</bdi></strong>],
  ['Date', entry => entry.recorded_on && <bdi>{entry.recorded_on}</bdi>],
  ['Description', entry => entry.is_service_payout ? t('Credited to your FixMate wallet') : entry.description],
]

export default function VendorWalletPage() {
  const { t, language } = useSiteLanguage()
  const records = useVendorRecords('/api/vendor/wallet')
  const money = new Intl.NumberFormat(language === 'ar' ? 'ar-JO' : 'en-JO', {
    style: 'currency', currency: 'JOD', minimumFractionDigits: 2, maximumFractionDigits: 2,
  })

  return (
    <>
      <header className="dashboard-heading"><h1>{t("Earnings")}</h1></header>
      {records.listing.netServiceEarnings != null && <div className="admin-record-summary">
        <div className="dashboard-panel"><span>{t('Net earnings from services')}</span>
          <strong><bdi>{money.format(records.listing.netServiceEarnings)}</bdi></strong></div>
      </div>}
      <section className="dashboard-panel admin-record-results booking-actions-table">
        <VendorRecords records={records} empty="No wallet transactions have been recorded." label="Wallet transactions" columns={columns(t, money)} />
      </section>
    </>
  )
}
