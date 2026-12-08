import { useEffect, useRef, useState } from 'react'
import AdminIcon from '../admin/shared/AdminIcon'
import AdminIconAction from '../admin/shared/AdminIconAction'
import useSiteLanguage from '../shared/useSiteLanguage'
import useVendorRecords from './useVendorRecords'
import VendorRecords from './VendorRecords'
import './vendor-portfolio.css'

const photoTypes = ['image/jpeg', 'image/png', 'image/webp']

function PortfolioForm({ records, onPublished, onClose }) {
  const { t } = useSiteLanguage()
  const [photo, setPhoto] = useState(null)
  const [photoError, setPhotoError] = useState('')
  const [attempted, setAttempted] = useState(false)

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url) }, [photo])

  function selectPhoto(event) {
    const file = event.currentTarget.files[0]
    if (!file) return
    if (!photoTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
      event.currentTarget.value = ''
      setPhoto(null)
      setPhotoError('Choose a JPG, PNG or WebP image up to 5 MB.')
      return
    }

    setPhotoError('')
    setPhoto({ name: file.name, url: URL.createObjectURL(file) })
  }

  async function submit(event) {
    event.preventDefault()
    if (records.saving || !photo) return
    setAttempted(true)
    if (await records.change('post', null, new FormData(event.currentTarget))) onPublished()
  }

  return <form className="portfolio-form" onSubmit={submit} aria-busy={records.saving}>
    <label className="portfolio-upload">
      <input name="photo" type="file" accept={photoTypes.join(',')} required disabled={records.saving} onChange={selectPhoto} />
      {photo && <img src={photo.url} alt="" />}
      <span className="portfolio-upload-copy">
        <span className="portfolio-upload-icon"><AdminIcon name="image" size={22} /></span>
        <strong>{t(photo ? 'Change photo' : 'Add photo')}</strong>
        <small dir="auto">{photo ? photo.name : t('JPG, PNG or WebP · up to 5 MB')}</small>
      </span>
    </label>
    {photoError && <p className="admin-record-error" role="alert">{t(photoError)}</p>}
    <label className="admin-record-field">{t('Project name')}<input name="name" maxLength={120} required disabled={records.saving} /></label>
    <label className="admin-record-field">{t('Description')}<textarea name="description" maxLength={1500} rows={3} required disabled={records.saving} /></label>
    {attempted && records.error && <p className="admin-record-error" role="alert">{t(records.error)}</p>}
    <footer className="portfolio-form-actions">
      <AdminIconAction className="vendor-primary-action portfolio-action" icon="check" type="submit"
        label="Publish project" showLabel disabled={records.saving} />
      <button type="button" className="portfolio-cancel" onClick={onClose} disabled={records.saving}>{t('Cancel')}</button>
    </footer>
  </form>
}

function PortfolioCard({ project, disabled, onHide }) {
  const [failedImage, setFailedImage] = useState(null)
  const hasImage = project.image_url && failedImage !== project.image_url

  return <li className="portfolio-card">
    <div className="portfolio-card-media" data-has-image={Boolean(hasImage)}>
      {hasImage ? <img src={project.image_url} alt="" loading="lazy" decoding="async"
        onError={() => setFailedImage(project.image_url)} /> : <AdminIcon name="image" size={36} />}
    </div>
    <div className="portfolio-card-copy">
      <h3 dir="auto">{project.name}</h3>
      <p dir="auto">{project.description}</p>
      <AdminIconAction className="portfolio-action portfolio-hide" icon="hidden" label="Hide project" showLabel
        disabled={disabled} onClick={() => onHide(project.id)} />
    </div>
  </li>
}

export default function VendorPortfolioPage() {
  const { t, language } = useSiteLanguage()
  const records = useVendorRecords('/api/vendor/portfolio')
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [hiding, setHiding] = useState(false)
  const dialog = useRef(null)
  const total = records.listing.pagination?.total

  useEffect(() => {
    const element = dialog.current
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])

  function openForm() {
    setNotice('')
    setHiding(false)
    setOpen(true)
  }

  async function hideProject(id) {
    if (!window.confirm(t('Hide this project from your public profile?'))) return
    setNotice('')
    setHiding(true)
    if (await records.change('delete', id)) {
      setHiding(false)
      setNotice('Project hidden.')
    }
  }

  return <div className="vendor-portfolio">
    <header className="portfolio-banner">
      <div className="portfolio-intro">
        <span className="portfolio-banner-icon"><AdminIcon name="image" size={26} /></span>
        <div>
          <h1>{t('Portfolio')}</h1>
          <p>{t('Published work appears on your public technician profile.')}</p>
        </div>
      </div>
      <AdminIconAction className="vendor-primary-action portfolio-action" icon="plus" label="Add a work sample" showLabel
        onClick={openForm} aria-haspopup="dialog" disabled={records.saving} />
    </header>
    {notice && <p className="portfolio-notice" role="status"><AdminIcon name="check" size={18} />{t(notice)}</p>}
    {hiding && records.error && <p className="portfolio-notice admin-record-error" role="alert">{t(records.error)}</p>}
    <section aria-labelledby="vendor-published-projects" aria-busy={records.listing.loading}>
      <header className="portfolio-gallery-heading">
        <h2 id="vendor-published-projects">{t('Published projects')}</h2>
        {total != null && <bdi>{total.toLocaleString(language === 'ar' ? 'ar-JO' : 'en-JO')}</bdi>}
      </header>
      <VendorRecords records={records} label="Portfolio" empty="No projects have been published." hideSinglePage
        renderList={items => <ul className="portfolio-gallery">
          {items.map(project => <PortfolioCard key={project.id} project={project} onHide={hideProject} disabled={records.saving} />)}
        </ul>} />
    </section>
    <dialog ref={dialog} className="admin-record-dialog portfolio-dialog" aria-labelledby="portfolio-dialog-title"
      onCancel={event => { event.preventDefault(); if (!records.saving) setOpen(false) }}>
      {open && <>
        <header className="portfolio-dialog-heading">
          <h2 id="portfolio-dialog-title">{t('Add a work sample')}</h2>
          <AdminIconAction className="portfolio-action" icon="close" label="Close dialog" disabled={records.saving} onClick={() => setOpen(false)} />
        </header>
        <PortfolioForm records={records} onClose={() => setOpen(false)} onPublished={() => {
          setOpen(false)
          setNotice('Project published.')
        }} />
      </>}
    </dialog>
  </div>
}
