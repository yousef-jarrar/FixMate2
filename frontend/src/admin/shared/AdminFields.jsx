export default function AdminFields({ title, fields, children }) {
  return (
    <section className="dashboard-panel admin-record-details">
      <h2>{title}</h2>
      <dl>
        {fields.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd dir="auto">{value ?? '-'}</dd>
          </div>
        ))}
      </dl>
      {children}
    </section>
  )
}
