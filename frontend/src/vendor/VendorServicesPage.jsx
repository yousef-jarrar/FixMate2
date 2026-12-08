import { useState } from 'react'
import { api } from '../api'
import AdminIconAction from '../admin/shared/AdminIconAction'
import useSiteLanguage from '../shared/useSiteLanguage'
import AdminTable from '../admin/shared/AdminTable'
import useAuth from '../useAuth'
import VendorOfferDialog from './VendorOfferDialog'
import RecordPagination from '../shared/RecordPagination'
import useVendorListing from './useVendorListing'

const endpoint = '/api/vendor/services'
const suggestionsEndpoint = `${endpoint}/suggestions`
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
  const offers = useVendorListing(endpoint, page, '', revision)

  function select(item) {
    setError('')
    setNotice('')
    setSelection(item)
  }

  async function changeOffer(method, url, fields, message) {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await api.get('/sanctum/csrf-cookie')
      await api.request({ method, url, data: fields })
      setSelection(null)
      if (url === endpoint || url === suggestionsEndpoint) setPage(1)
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
    if (selection.suggestion) {
      if (selection.offer) {
        fields.set('_method', 'PATCH')
        return changeOffer('post', `${suggestionsEndpoint}/${selection.offer.id}`, fields, 'Service suggestion sent for review again.')
      }
      return changeOffer('post', suggestionsEndpoint, fields, 'Service suggestion sent for review.')
    }
    if (selection.offer) {
      fields.set('_method', 'PATCH')
      return changeOffer('post', `${endpoint}/${selection.offer.id}`, fields, 'Offer updated.')
    }
    fields.set('service_id', selection.service.id)
    return changeOffer('post', endpoint, fields, 'Offer published.')
  }

  const columns = [
    ['Service', offer => <div className="vendor-offer-info">{offer.image_url && <img className="vendor-offer-image" src={offer.image_url} alt="" loading="lazy" decoding="async" />}
      <div><strong dir="auto">{offer.name}</strong><p dir="auto">{offer.description}</p>
      {offer.status === 'rejected' && offer.rejection_reason && <p className="vendor-rejection-note" dir="auto">{offer.rejection_reason}</p>}</div></div>],
    ['Price', offer => <bdi>{offer.price} {t("JOD")}</bdi>],
    ['Duration', offer => offer.duration_minutes && <bdi>{offer.duration_minutes} {t("min")}</bdi>],
    ['Status', offer => <span className="admin-status" data-status={offer.status}>{t(statusLabels[offer.status] ?? offer.status)}</span>],
    ['Actions', offer => {
      if (offer.can_resubmit_suggestion) {
        return <AdminIconAction icon="edit" label="Edit rejected suggestion" showLabel aria-haspopup="dialog"
          disabled={saving} onClick={() => select({ offer, suggestion: true })} />
      }
      if (offer.status !== 'active') return null

      return (
        <div className="admin-record-actions">
          <AdminIconAction icon="edit" label="Edit offer" disabled={saving} onClick={() => select({ offer })} />
          <AdminIconAction icon="archive" label="Archive offer" danger disabled={saving}
            onClick={() => changeOffer('delete', endpoint + '/' + offer.id, undefined, 'Offer archived.')} />
        </div>
      )
    }],
  ]

  return (
    <div aria-busy={saving}>
      <header className="dashboard-heading">
        <h1>{t('My services')}</h1>
        <div className="admin-record-actions">
          <AdminIconAction className="vendor-primary-action" icon="plus" label="Add service" aria-haspopup="dialog" showLabel disabled={saving} onClick={() => select({})} />
          <AdminIconAction icon="requests" label="Suggest a new service" aria-haspopup="dialog" showLabel disabled={saving} onClick={() => select({ suggestion: true })} />
        </div>
      </header>
      {notice && <p className="dashboard-message" role="status">{t(notice)}</p>}
      {error && !selection && <p className="dashboard-message admin-record-error" role="alert">{t(error)}</p>}
      <section className="dashboard-panel admin-record-results vendor-responsive-records" aria-labelledby="vendor-offers-title">
        <header className="dashboard-panel-heading vendor-section-heading">
          <h2 id="vendor-offers-title">{t('Your offers')}</h2>
          {offers.pagination && <span className="vendor-result-count">{offers.pagination.total} {t(offers.pagination.total === 1 ? 'offer' : 'offers')}</span>}
        </header>
        {offers.loading && <p role="status">{t("Loading your offers.")}</p>}
        {offers.error && <div className="dashboard-message"><p role="alert">{t(offers.error)}</p>
          <AdminIconAction icon="retry" label="Try again" onClick={() => setRevision(value => value + 1)} /></div>}
        {offers.items && <AdminTable label={t('Your offers')} columns={columns.map(([heading, cell]) => [t(heading), cell])} rows={offers.items} emptyMessage={t('You have no offers yet.')} />}
        <RecordPagination pagination={offers.pagination} label="Offer pages" onPageChange={setPage} />
      </section>
      <VendorOfferDialog selection={selection} saving={saving} error={error} revision={revision}
        onClose={() => select(null)} onSelect={select} onSave={saveOffer} />
    </div>
  )
}
