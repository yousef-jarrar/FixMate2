import EmptyIllustration from '../../shared/EmptyIllustration'
import { useAdminLocale } from '../adminLocale'
import recordsStyles from './records.module.css'
import bookingActionsStyles from '../../shared/booking-actions.module.css'
import vendorServicesStyles from '../../vendor/vendor-services.module.css'
export default function AdminTable({ label, columns, rows, emptyMessage }) {
  const { t } = useAdminLocale()
  return (
    <div className={`${recordsStyles['admin-record-table-wrap']} ${vendorServicesStyles['admin-record-table-wrap']}`} role="region" aria-label={label} tabIndex={0}>
      <table className={`${recordsStyles['admin-record-table']} ${bookingActionsStyles['admin-record-table']} ${vendorServicesStyles['admin-record-table']}`}>
        <thead>
          <tr>{columns.map(([heading]) => <th key={heading} scope="col">{heading}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td className={`${recordsStyles['admin-table-empty']} ${vendorServicesStyles['admin-table-empty']}`} colSpan={columns.length}><EmptyIllustration />{emptyMessage ?? t('No records found.')}</td></tr>
          ) : rows.map((row, index) => (
            <tr key={row.id} data-transaction={row.transaction_type} data-record-status={row.status ?? row.application_status ?? undefined}>
              {columns.map(([heading, cell, field]) => <td key={heading} data-field={field} data-label={heading}>{cell(row, index) ?? '-'}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
