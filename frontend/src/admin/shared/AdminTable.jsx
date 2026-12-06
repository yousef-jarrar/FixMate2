export default function AdminTable({ label, columns, rows, emptyMessage = 'No records found.' }) {
  return (
    <div className="admin-record-table-wrap" role="region" aria-label={label} tabIndex={0}>
      <table className="admin-record-table">
        <thead>
          <tr>{columns.map(([heading]) => <th key={heading} scope="col">{heading}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td className="admin-table-empty" colSpan={columns.length}>{emptyMessage}</td></tr>
          ) : rows.map((row, index) => (
            <tr key={row.id} data-record-status={row.status ?? row.application_status ?? undefined}>
              {columns.map(([heading, cell]) => <td key={heading} data-label={heading}>{cell(row, index) ?? '-'}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
