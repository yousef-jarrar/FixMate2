import { useAdminLocale } from '../adminLocale'
export default function AdminSummary({ items }) {
  const { t } = useAdminLocale()
  return (
    <section className="admin-record-summary" aria-label={t('Summary')}>
      {items.map(([name, value]) => (
        <div className="dashboard-panel" key={name}><span>{name}</span><strong>{value}</strong></div>
      ))}
    </section>
  )
}
