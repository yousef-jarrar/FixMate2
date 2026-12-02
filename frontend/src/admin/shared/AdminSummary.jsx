export default function AdminSummary({ items }) {
  return (
    <section className="admin-record-summary" aria-label="Summary">
      {items.map(([name, value]) => (
        <div className="dashboard-panel" key={name}><span>{name}</span><strong>{value}</strong></div>
      ))}
    </section>
  )
}
