import AdminIconAction from '../admin/shared/AdminIconAction'
import AdminTable from '../admin/shared/AdminTable'
import RecordPagination from '../shared/RecordPagination'
import useSiteLanguage from '../shared/useSiteLanguage'

export default function VendorRecords({ records, empty, label, columns, renderList, hideSinglePage }) {
  const { t } = useSiteLanguage()
  const { listing, reload, setPage } = records
  return (
    <>
      {listing.loading && <p className="dashboard-message" role="status">{t('Loading.')}</p>}
      {listing.error && <div className="dashboard-message"><p role="alert">{t(listing.error)}</p>
        <AdminIconAction icon="retry" label="Try again" onClick={reload} /></div>}
      {listing.items && (
        <>
          {renderList ? (
            listing.items.length ? renderList(listing.items) : <p className="vendor-empty-records" role="status">{t(empty)}</p>
          ) : <AdminTable label={t(label)} columns={columns.map(([heading, cell]) => [t(heading), cell])} rows={listing.items} emptyMessage={t(empty)} />}
          {(!hideSinglePage || listing.pagination?.last_page > 1) && <RecordPagination pagination={listing.pagination} onPageChange={setPage} label={t('Pages')} />}
        </>
      )}
    </>
  )
}
