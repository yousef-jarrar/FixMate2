import AdminIcon from '../admin/shared/AdminIcon'
import { useAdminLocale } from '../admin/adminLocale'
import { adminDate, amount, label } from '../admin/shared/adminDisplay'
import useVendorRecords from './useVendorRecords'
import VendorRecords from './VendorRecords'
import './vendor-activity.css'

function WalletEntry({ entry }) {
  const { t } = useAdminLocale()
  return <li className="vendor-wallet-entry">
    <div className="vendor-wallet-booking">
      <span className="vendor-activity-icon"><AdminIcon name={entry.is_service_payout ? 'bookings' : 'wallet'} /></span>
      <div>
        <h3 dir="auto">{entry.service_name || t('Booking #{id}', { id: entry.booking_id })}</h3>
        <p>
          {t(entry.is_service_payout ? 'Service earnings' : label(entry.transaction_type))}
          {entry.recorded_on && <> <span aria-hidden="true">·</span> <time dateTime={entry.recorded_on}>{adminDate(entry.recorded_on)}</time></>}
        </p>
      </div>
    </div>
    <dl className="vendor-wallet-breakdown">
      {entry.service_total != null && <div>
        <dt>{t('Service price')}</dt>
        <dd><bdi>{amount(entry.service_total)}</bdi></dd>
      </div>}
      {entry.platform_commission != null && <div>
        <dt>{t('Platform commission')}</dt>
        <dd><bdi>{amount(entry.platform_commission)}</bdi></dd>
      </div>}
      <div className="vendor-wallet-credit">
        <dt>{t(entry.is_service_payout ? 'Net earnings' : 'Wallet amount')}</dt>
        <dd><bdi>{amount(entry.amount)}</bdi></dd>
      </div>
    </dl>
    {!entry.is_service_payout && entry.description && <p className="vendor-wallet-note" dir="auto">{entry.description}</p>}
  </li>
}

export default function VendorWalletPage() {
  const { t } = useAdminLocale()
  const records = useVendorRecords('/api/vendor/wallet')
  const total = records.listing.netServiceEarnings

  return <div className="vendor-activity">
    <header className="vendor-activity-header">
      <div className="vendor-activity-title">
        <span className="vendor-activity-icon"><AdminIcon name="wallet" size={25} /></span>
        <h1>{t('Earnings')}</h1>
      </div>
      {total != null && <div className="vendor-wallet-total">
        <span>{t('Net earnings from services')}</span>
        <strong><bdi>{amount(total)}</bdi></strong>
      </div>}
    </header>
    <section aria-labelledby="vendor-wallet-transactions" aria-busy={records.listing.loading}>
      <h2 id="vendor-wallet-transactions" className="vendor-activity-heading">{t('Wallet transactions')}</h2>
      <VendorRecords records={records} empty="No wallet transactions have been recorded." label="Wallet transactions" hideSinglePage
        renderList={items => <ul className="vendor-activity-list" aria-label={t('Wallet transactions')}>
          {items.map(entry => <WalletEntry key={entry.id} entry={entry} />)}
        </ul>} />
    </section>
  </div>
}
