import { useRef } from 'react'
import useVendorRecords from './useVendorRecords'
import VendorRecords from './VendorRecords'
import AdminIconAction from '../admin/shared/AdminIconAction'
import useSiteLanguage from '../shared/useSiteLanguage'

export default function VendorPortfolioPage() {
  const { t } = useSiteLanguage()
  const records = useVendorRecords('/api/vendor/portfolio')
  const form = useRef(null)

  async function submit(event) {
    event.preventDefault()
    if (await records.change('post', null, new FormData(event.currentTarget))) form.current?.reset()
  }

  const columns = [
    ['Project', item => <bdi>{item.name}</bdi>],
    ['Description', item => <bdi>{item.description}</bdi>],
    ['Actions', item => <AdminIconAction icon="archive" label="Hide project" disabled={records.saving}
      onClick={() => { if (window.confirm(t('Hide this project from your public profile?'))) records.change('delete', item.id) }} />],
  ]

  return <>
    <header className="dashboard-heading"><div><h1>{t('Work samples')}</h1>
      <p>{t('Add a photo and a short description of a completed job. Published projects appear on your public technician profile.')}</p></div></header>
    {records.error && <p role="alert">{t(records.error)}</p>}
    <div className="vendor-services-columns">
    <section className="dashboard-panel">
      <h2>{t('Published projects')}</h2>
      <VendorRecords records={records} label="Portfolio" empty="No projects have been published." columns={columns} />
    </section>
    <section className="dashboard-panel admin-record-form">
      <h2>{t('Add a work sample')}</h2>
      <form ref={form} className="admin-record-form" onSubmit={submit}>
        <label className="admin-record-field">{t('Project name')}<input name="name" maxLength={120} required /></label>
        <label className="admin-record-field">{t('Description')}<textarea name="description" maxLength={1500} rows={3} required /></label>
        <label className="admin-record-field">{t('Photo')}<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
        <AdminIconAction icon="save" type="submit" label="Publish project" disabled={records.saving} />
      </form>
    </section>
    </div>
  </>
}
