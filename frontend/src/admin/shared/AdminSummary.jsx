import { useAdminLocale } from '../adminLocale'
import adminStyles from '../admin.module.css'
import recordsStyles from './records.module.css'
export default function AdminSummary({ items }) {
  const { t } = useAdminLocale()
  return (
    <section className={recordsStyles['admin-record-summary']} aria-label={t('Summary')}>
      {items.map(([name, value]) => (
        <div className={adminStyles['dashboard-panel']} data-dashboard-panel="" key={name}><span>{name}</span><strong>{value}</strong></div>
      ))}
    </section>
  )
}
