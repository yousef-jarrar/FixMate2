import { notify } from '../shared/interactions'
import AdminIcon from '../admin/shared/AdminIcon'
import { useEffect, useState } from 'react'
import AdminIconAction from '../admin/shared/AdminIconAction'
import useSiteLanguage from '../shared/useSiteLanguage'
import { bookingUrls } from '../api/bookings'
import useVendorRecords from './useVendorRecords'
import VendorRecords from './VendorRecords'
import adminStyles from '../admin/admin.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import vendorServicesStyles from './vendor-services.module.css'

export default function VendorDispatchPage() {
  const { t, language } = useSiteLanguage()
  const [view, setView] = useState('all')
  const records = useVendorRecords(bookingUrls.vendorDispatch, '?view=' + view)
  const { reload } = records
  useEffect(() => {
    const timer = window.setInterval(reload, 30000)
    window.addEventListener('focus', reload)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', reload)
    }
  }, [reload])

  const moment = new Intl.DateTimeFormat(language === 'ar' ? 'ar-JO' : 'en-JO', {
    timeZone: 'Asia/Amman', dateStyle: 'short', timeStyle: 'short',
  })

  const money = new Intl.NumberFormat(language === 'ar' ? 'ar-JO' : 'en-JO', {
    style: 'currency', currency: 'JOD',
  })

  return <>
    <header data-vendor-banner="" className={adminStyles['dashboard-heading']} data-dashboard-heading=""><div><h1><AdminIcon name="tool" size={22} />{t('Quick repair requests')}</h1>
      <p>{t('Requests appear when your service, coverage, price and available hours match. The first technician to accept gets the booking.')}</p></div>
      <AdminIconAction icon="categories" label="Service coverage" showLabel to="/vendor/coverage" /></header>
    {records.error && <p role="alert">{t(records.error)}</p>}
    <section className={`${adminStyles['dashboard-panel']} vendor-dispatch-panel`} data-dashboard-panel="">
      <div className={vendorServicesStyles['vendor-dispatch-controls']}>
        <label className={recordsStyles['admin-record-field']} data-admin-record-field="">{t('Show requests')}
          <select value={view} onChange={event => { records.setPage(1); setView(event.target.value) }}>
            <option value="all">{t('All matching requests')}</option>
            <option value="open">{t('Open to accept')}</option>
            <option value="history">{t('Request history')}</option>
          </select>
        </label>
        <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
          {records.listing.openCount != null && <strong className={vendorServicesStyles['vendor-dispatch-count']}>
            <bdi>{records.listing.openCount}</bdi> {t('Open to accept')}
          </strong>}
          <AdminIconAction icon="retry" label="Refresh requests" onClick={reload} />
        </div>
      </div>
      <VendorRecords records={records} empty="No quick repair requests match your services." label="Quick repairs"
        renderList={items => <ul className={vendorServicesStyles['vendor-request-list']} aria-label={t('Quick repairs')}>
          {items.map(item => <li key={item.id} className={vendorServicesStyles['vendor-request-card']} data-status={item.status}>
            <header>
              <div>
                <p><bdi>#{item.id}</bdi> · <bdi>{item.area}</bdi>{item.example && <> · {t('Demo request')}</>}</p>
                <h2 dir="auto">{item.service?.name}</h2>
              </div>
              <span className={recordsStyles['admin-status']} data-admin-status="" data-status={item.status}>
                {t({ open: 'Open to accept', accepted: 'Accepted', cancelled: 'Cancelled', declined: 'Declined request', expired: 'Expired' }[item.status] ?? item.status)}
              </span>
            </header>
            <dl>
              <div><dt>{t('Budget')}</dt><dd><bdi>{money.format(item.max_price)}</bdi></dd>
                {Number(item.rapid_fee) > 0 && <small>{t('Includes quick repair fee')} <bdi>{money.format(item.rapid_fee)}</bdi></small>}
              </div>
              <div><dt>{t(item.status === 'cancelled' ? 'Cancelled at' : 'Respond by')}</dt><dd><time dateTime={item.expires_at}>{moment.format(new Date(item.expires_at))}</time></dd></div>
            </dl>
            {item.status === 'open' && <AdminIconAction className={vendorServicesStyles['vendor-primary-action']} icon="check" label="Accept request" showLabel
              disabled={records.saving} onClick={async () => {
          if (await records.change('post', item.id)) notify(language === 'ar' ? 'تم قبول الطلب' : 'Request accepted')
        }} />}
            {item.status === 'open' && item.targeted && <AdminIconAction icon="close" label="Decline request" showLabel danger
              disabled={records.saving} onClick={() => records.change('post', item.id + '/decline')} />}
            {item.status === 'accepted' && <AdminIconAction icon="bookings" label="View bookings" showLabel to="/vendor/bookings" />}
          </li>)}
        </ul>} />
    </section>
  </>
}
