import { useState } from 'react'
import DashboardActivitySearch from '../shared/DashboardActivitySearch'
import AdminIcon from '../admin/shared/AdminIcon'
import { useAdminLocale } from '../admin/adminLocale'
import { adminDate, amount, label } from '../admin/shared/adminDisplay'
import useVendorRecords from './useVendorRecords'
import VendorRecords from './VendorRecords'
import vendorActivityStyles from './vendor-activity.module.css'

function WalletEntry({ entry }) {
  const { t } = useAdminLocale()
  return <li className={vendorActivityStyles['vendor-wallet-entry']}>
    <div className={vendorActivityStyles['vendor-wallet-booking']}>
      <span className={vendorActivityStyles['vendor-activity-icon']}><AdminIcon name={entry.is_service_payout ? 'bookings' : 'wallet'} /></span>
      <div>
        <h3><bdi>{entry.service_name || t('Booking #{id}', { id: entry.booking_id })}</bdi></h3>
        <p>
          {t(entry.is_service_payout ? 'Service earnings' : label(entry.transaction_type))}
          {entry.recorded_on && <> <span aria-hidden="true">·</span> <time dateTime={entry.recorded_on}>{adminDate(entry.recorded_on)}</time></>}
        </p>
        {!entry.is_service_payout && entry.description && <p className={vendorActivityStyles['vendor-wallet-note']}><bdi>{t(entry.description)}</bdi></p>}
      </div>
    </div>
    <dl className={vendorActivityStyles['vendor-wallet-breakdown']}>
      {entry.service_total != null && <div>
        <dt>{t(entry.rapid_fee > 0 ? 'Total including quick repair fee' : 'Service price')}</dt>
        <dd><bdi>{amount(entry.service_total)}</bdi></dd>
      </div>}
      {entry.platform_commission != null && <div>
        <dt>{t('Platform commission')}</dt>
        <dd><bdi>{amount(entry.platform_commission)}</bdi>
          {entry.rapid_fee > 0 && <small style={{ display: 'block' }}>{t('Commission on rush fee')} · {amount(entry.fee_commission)}</small>}
        </dd>
      </div>}
      <div className={vendorActivityStyles['vendor-wallet-credit']}>
        <dt>{t(entry.is_service_payout ? 'Net earnings' : 'Wallet amount')}</dt>
        <dd><bdi>{amount(entry.amount)}</bdi>
          {entry.rapid_fee > 0 && <small style={{ display: 'block' }}>{t('Net rush fee')} · {amount(entry.rapid_fee - entry.fee_commission)}</small>}
        </dd>
      </div>
    </dl>

  </li>
}

export default function VendorWalletPage() {
  const { t } = useAdminLocale()
  const [filters, setFilters] = useState({})
  const query = new URLSearchParams(filters)
  const records = useVendorRecords('/api/vendor/wallet', query.size ? '?' + query : '')

  function updateSearch(values) {
    records.setPage(1)
    setFilters(values)
  }
  const total = records.listing.netServiceEarnings

  return <div className={vendorActivityStyles['vendor-activity']}>
    <header data-vendor-banner="" className={vendorActivityStyles['vendor-activity-header']}>
      <div className={vendorActivityStyles['vendor-activity-title']}>
        <span className={vendorActivityStyles['vendor-activity-icon']}><AdminIcon name="wallet" size={25} /></span>
        <h1>{t('Earnings')}</h1>
      </div>
      {total != null && <div className={vendorActivityStyles['vendor-wallet-total']}>
        <span>{t('Net earnings from services')}</span>
        <strong><bdi>{amount(total)}</bdi></strong>
      </div>}
    </header>
    <section aria-labelledby="vendor-wallet-transactions" aria-busy={records.listing.loading}>
      <h2 id="vendor-wallet-transactions" className={vendorActivityStyles['vendor-activity-heading']}>{t('Wallet transactions')}</h2>
      <DashboardActivitySearch label="Search wallet transactions" filters={filters} onSearch={updateSearch} />
      <VendorRecords records={records} empty={query.size ? 'No wallet transactions match your search.' : 'No wallet transactions have been recorded.'} label="Wallet transactions" hideSinglePage
        renderList={items => <ul className={vendorActivityStyles['vendor-activity-list']} aria-label={t('Wallet transactions')}>
          {items.map(entry => <WalletEntry key={entry.id} entry={entry} />)}
        </ul>} />
    </section>
  </div>
}
