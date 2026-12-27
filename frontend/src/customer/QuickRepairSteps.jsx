import useSiteLanguage from '../shared/useSiteLanguage'
import styles from './quick-repair.module.css'

const symbols = {
  'كهرباء': ['M14 2 4 14h7l-1 8 10-13h-7z', '#bb570b'],
  'سباكة': ['M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13ZM8 15q0 3 3 3', '#177bad'],
  'نجارة': ['M4 22h16M6 22V3h12v19M14 13h1', '#a95c28'],
  'تكييف وتدفئة': ['M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3', '#088781'],
  'صيانة الأجهزة': ['M4 2h16v20H4zM4 7h16M7 5h1M16 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0', '#6862bc'],
  'تنظيف': ['M10 4l2 7 7 2-7 2-2 7-2-7-6-2 6-2zM19 2v6M16 5h6', '#15865d'],
  'دهان وترميم': ['M3 3h15v6H3zM18 6h3v6l-9 2v7h-2v-6', '#b44960'],
  'أقفال ومفاتيح': ['M5 10h14v12H5zM8 10V6a4 4 0 0 1 8 0v4M12 15v2', '#8762b0'],
  'حدادة ولحام': ['M3 5h13l5 5h-8V8H3zM9 8v13h4V8', '#537387'],
}

export function RepairTypes({ services, category, choose, disabled }) {
  const { language } = useSiteLanguage()
  const categories = new Map(services.filter(s => s.category).map(s => [s.category, s.category_label]))
  if (!categories.size) return null
  return <div className={styles.types} role="group" aria-label={language === 'ar' ? 'نوع العطل' : 'Repair type'}>
    {Array.from(categories, ([name, label]) => {
      const [path, color] = symbols[name] ?? ['M4 4h16v16H4zM8 12h8M12 8v8', '#20746a']
      return <button type="button" key={name} disabled={disabled} aria-pressed={category === name}
        onClick={() => choose(category === name ? '' : name)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" style={{ '--icon': color }}>
          <path d={path} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>{label || name}
      </button>
    })}
  </div>
}

export function RepairSteps({ booking }) {
  const { language } = useSiteLanguage()
  const labels = language === 'ar' ? ['إرسال الطلب', 'انتظار الرد', 'قبول الفني', 'تأكيد الزيارة'] : ['Sent', 'Waiting', 'Accepted', 'Confirmed']
  const confirmed = ['confirmed', 'paid', 'in_progress', 'awaiting_balance', 'completed'].includes(booking?.status)
  const step = confirmed ? 3 : booking ? 2 : 1
  return <ol className={styles.steps}>
    {labels.map((label, i) => <li key={label} data-done={i < step || confirmed} aria-current={step === i ? 'step' : undefined}>
      <span aria-hidden="true">{i < step || confirmed ? '✓' : i + 1}</span>{label}
    </li>)}
  </ol>
}
