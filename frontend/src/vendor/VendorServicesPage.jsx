import AdminIcon from '../admin/shared/AdminIcon'
import { useState } from 'react'
import { archiveVendorOffer, saveVendorOffer, vendorServicesUrl } from '../api/catalog'
import AdminIconAction from '../admin/shared/AdminIconAction'
import useSiteLanguage from '../shared/useSiteLanguage'
import AdminTable from '../admin/shared/AdminTable'
import useAuth from '../useAuth'
import VendorOfferDialog from './VendorOfferDialog'
import RecordPagination from '../shared/RecordPagination'
import useVendorListing from './useVendorListing'
import adminStyles from '../admin/admin.module.css'
import recordsStyles from '../admin/shared/records.module.css'
import vendorServicesStyles from './vendor-services.module.css'

const statusLabels = { active: 'Active', inactive: 'Archived', pending: 'Pending review', rejected: 'Rejected' }

export default function VendorServicesPage() {
  const { t } = useSiteLanguage()
  const { expireSession } = useAuth()
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const [selection, setSelection] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const offers = useVendorListing(vendorServicesUrl, page, '', revision)

  function select(item) {
    setError('')
    setNotice('')
    setSelection(item)
  }

  async function changeOffer(request, message, resetPage = false) {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await request()
      setSelection(null)
      if (resetPage) setPage(1)
      setRevision(value => value + 1)
      setNotice(message)
    } catch (failure) {
      const response = failure.response
      if ([401, 419].includes(response?.status)) expireSession()
      else if (response?.status === 422) setError(Object.values(response.data?.errors ?? {}).flat()[0] || response.data?.message || 'Check the offer details.')
      else if (response?.status === 413) setError('The photo is too large. Choose a photo up to 2 MB.')
      else if (response?.status === 409) {
        setRevision(value => value + 1)
        setError(response.data.message || 'This offer changed. Refresh and try again.')
      } else setError('Could not save the offer. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  function saveOffer(fields) {
    const { offer, service, suggestion } = selection
    const message = suggestion
      ? (offer ? 'Service suggestion sent for review again.' : 'Service suggestion sent for review.')
      : (offer ? 'Offer updated.' : 'Offer published.')
    const details = { offerId: offer?.id, serviceId: service?.id, suggestion }
    return changeOffer(() => saveVendorOffer(fields, details), message, !offer)
  }

  const columns = [
    ['Service', offer => <div className={vendorServicesStyles['vendor-offer-info']}>{offer.image_url && <img className={vendorServicesStyles['vendor-offer-image']} src={offer.image_url} alt="" loading="lazy" decoding="async" />}
      <div><strong dir="auto">{offer.name}</strong><p dir="auto">{offer.description}</p>
      {offer.status === 'rejected' && offer.rejection_reason && <p className={vendorServicesStyles['vendor-rejection-note']} dir="auto">{offer.rejection_reason}</p>}</div></div>],
    ['Price', offer => <bdi>{offer.price} {t("JOD")}</bdi>],
    ['Duration', offer => offer.duration_minutes && <bdi>{offer.duration_minutes} {t("min")}</bdi>],
    ['Status', offer => <span className={recordsStyles['admin-status']} data-admin-status="" data-status={offer.status}>{t(statusLabels[offer.status] ?? offer.status)}</span>],
    ['Actions', offer => {
      if (offer.can_resubmit_suggestion) {
        return <AdminIconAction icon="edit" label="Edit rejected suggestion" showLabel aria-haspopup="dialog"
          disabled={saving} onClick={() => select({ offer, suggestion: true })} />
      }
      if (offer.status !== 'active') return null

      return (
        <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
          <AdminIconAction icon="edit" label="Edit offer" disabled={saving} onClick={() => select({ offer })} />
          <AdminIconAction icon="archive" label="Archive offer" danger disabled={saving}
            onClick={() => changeOffer(() => archiveVendorOffer(offer.id), 'Offer archived.')} />
        </div>
      )
    }],
  ]

  return (
    <div aria-busy={saving}>
      <header data-vendor-banner="" className={adminStyles['dashboard-heading']} data-dashboard-heading="">
        <h1><AdminIcon name="tool" size={22} />{t('My services')}</h1>
        <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
          <AdminIconAction className={vendorServicesStyles['vendor-primary-action']} icon="plus" label="Add service" aria-haspopup="dialog" showLabel disabled={saving} onClick={() => select({})} />
          <AdminIconAction icon="requests" label="Suggest a new service" aria-haspopup="dialog" showLabel disabled={saving} onClick={() => select({ suggestion: true })} />
        </div>
      </header>
      {notice && <p className={adminStyles['dashboard-message']} data-dashboard-message="" role="status">{t(notice)}</p>}
      {error && !selection && <p className={`${adminStyles['dashboard-message']} ${recordsStyles['admin-record-error']}`} data-dashboard-message="" role="alert">{t(error)}</p>}
      <section className={`${adminStyles['dashboard-panel']} ${recordsStyles['admin-record-results']} ${vendorServicesStyles['vendor-responsive-records']}`} data-dashboard-panel="" aria-labelledby="vendor-offers-title">
        <header className={`${adminStyles['dashboard-panel-heading']} ${vendorServicesStyles['vendor-section-heading']}`} data-dashboard-panel-heading="">
          <h2 id="vendor-offers-title">{t('Your offers')}</h2>
          {offers.pagination && <span className={vendorServicesStyles['vendor-result-count']}>{offers.pagination.total} {t(offers.pagination.total === 1 ? 'offer' : 'offers')}</span>}
        </header>
        {offers.loading && <p role="status">{t("Loading your offers.")}</p>}
        {offers.error && <div className={adminStyles['dashboard-message']} data-dashboard-message=""><p role="alert">{t(offers.error)}</p>
          <AdminIconAction icon="retry" label="Try again" onClick={() => setRevision(value => value + 1)} /></div>}
        {offers.items && <AdminTable label={t('Your offers')} columns={columns.map(([heading, cell]) => [t(heading), cell])} rows={offers.items} emptyMessage={t('You have no offers yet.')} />}
        <RecordPagination pagination={offers.pagination} label="Offer pages" onPageChange={setPage} />
      </section>
      <VendorOfferDialog selection={selection} saving={saving} error={error} revision={revision}
        onClose={() => select(null)} onSelect={select} onSave={saveOffer} />
    </div>
  )
}
