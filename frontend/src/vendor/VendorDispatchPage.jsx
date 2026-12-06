import { useEffect, useState } from 'react'
import AdminIconAction from '../admin/shared/AdminIconAction'
import useSiteLanguage from '../shared/useSiteLanguage'
import useVendorRecords from './useVendorRecords'
import VendorRecords from './VendorRecords'

export default function VendorDispatchPage() {
  const { t, language } = useSiteLanguage()
  const [view, setView] = useState('all')
  const records = useVendorRecords('/api/vendor/dispatch', '?view=' + view)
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
  const columns = [
    ['Request', item => '#' + item.id],
    ['Service', item => <><bdi>{item.service?.name}</bdi>{item.example && <div><small>{t('Demo request')}</small></div>}</>],
    ['Area', item => <bdi>{item.area}</bdi>],
    ['Budget', item => <><bdi>{item.max_price} {t('JOD')}</bdi>
      {Number(item.rapid_fee) > 0 && <div><small>{t('Includes quick repair fee')} <bdi>{item.rapid_fee} {t('JOD')}</bdi></small></div>}
    </>],
    ['Respond by', item => <bdi>{moment.format(new Date(item.expires_at))}</bdi>],
    ['Status', item => <span className="admin-status" data-status={item.status}>
      {t({ open: 'Open to accept', accepted: 'Accepted', expired: 'Expired' }[item.status])}</span>],
    ...(records.listing.items?.some(item => item.status !== 'expired') ? [
      ['Actions', item => item.status === 'open'
        ? <AdminIconAction icon="check" label="Accept request" disabled={records.saving} onClick={() => records.change('post', item.id)} />
        : item.status === 'accepted' && <AdminIconAction icon="bookings" label="View bookings" to="/vendor/bookings" />],
    ] : []),
  ]

  return <>
    <header className="dashboard-heading"><div><h1>{t('Quick repair requests')}</h1>
      <p>{t('Requests appear when your service, coverage, price and available hours match. The first technician to accept gets the booking.')}</p></div>
      <AdminIconAction icon="categories" label="Service coverage" to="/vendor/coverage" /></header>
    {records.error && <p role="alert">{t(records.error)}</p>}
    <section className="dashboard-panel booking-actions-table vendor-dispatch-panel">
      <div className="vendor-dispatch-controls">
        <label className="admin-record-field">{t('Show requests')}
          <select value={view} onChange={event => { records.setPage(1); setView(event.target.value) }}>
            <option value="all">{t('All matching requests')}</option>
            <option value="open">{t('Open to accept')}</option>
            <option value="history">{t('Request history')}</option>
          </select>
        </label>
        <div className="admin-record-actions">
          {records.listing.openCount != null && <strong className="vendor-dispatch-count">
            <bdi>{records.listing.openCount}</bdi> {t('Open to accept')}
          </strong>}
          <AdminIconAction icon="retry" label="Refresh requests" onClick={reload} />
        </div>
      </div>
      <VendorRecords records={records} empty="No quick repair requests match your services." label="Quick repairs" columns={columns} />
    </section>
  </>
}
