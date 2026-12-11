import adminStyles from '../admin.module.css'
import recordsStyles from './records.module.css'
export default function AdminFields({ title, fields, children }) {
  return (
    <section className={`${adminStyles['dashboard-panel']} ${recordsStyles['admin-record-details']}`} data-dashboard-panel="">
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
