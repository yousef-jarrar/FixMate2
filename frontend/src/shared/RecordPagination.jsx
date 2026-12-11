import useSiteLanguage from './useSiteLanguage'
import AdminIconAction from '../admin/shared/AdminIconAction'
import recordsStyles from '../admin/shared/records.module.css'

export default function RecordPagination({ pagination, onPageChange, label }) {
  const { t } = useSiteLanguage()
  if (!pagination || pagination.total === 0) return null

  const { current_page: page, last_page: lastPage, per_page: perPage, total } = pagination
  const offset = (page - 1) * perPage
  return (
    <nav className={`${recordsStyles['record-pagination']} ${recordsStyles['admin-record-pagination']}`} data-record-pagination="" aria-label={t(label)}>
      <span>{page <= lastPage ? <><bdi>{offset + 1}–{Math.min(offset + perPage, total)}</bdi> {t('of')} {total}</> : <>{total} {t('results')}</>}</span>
      <div className={recordsStyles['admin-record-actions']} data-admin-record-actions="">
        <AdminIconAction icon="back" label="Previous page" directional disabled={page <= 1} onClick={() => onPageChange(Math.min(page - 1, lastPage))} />
        <span>{t("Page")} {page} {t("of")} {lastPage}</span>
        <AdminIconAction icon="next" label="Next page" directional disabled={page >= lastPage} onClick={() => onPageChange(page + 1)} />
      </div>
    </nav>
  )
}
