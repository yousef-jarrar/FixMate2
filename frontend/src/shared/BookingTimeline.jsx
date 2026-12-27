import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from './useSiteLanguage'
import styles from './timeline.module.css'

const stages = [
  ['الطلب', 'Request'],
  ['القبول', 'Approval'],
  ['العربون', 'Deposit'],
  ['الزيارة', 'Visit'],
  ['دفع الباقي', 'Balance'],
  ['الاكتمال', 'Complete'],
]

const currentStage = {
  pending: 1, approved: 2, awaiting_payment: 2, confirmed: 3,
  paid: 3, in_progress: 3, awaiting_balance: 4, completed: 5,
}

const stopped = {
  cancelled: ['أُلغي الحجز', 'Booking cancelled'],
  expired: ['انتهت المهلة', 'Request expired'],
  rejected: ['رُفض الطلب', 'Request declined'],
  declined: ['رُفض الطلب', 'Request declined'],
  refunded: ['تم الاسترداد', 'Refunded'],
  objection_pending: ['الاسترداد قيد المراجعة', 'Refund under review'],
}

export default function BookingTimeline({ booking }) {
  const { language } = useSiteLanguage()
  const locale = language === 'ar' ? 0 : 1
  const status = booking.payment_status === 'refunded' ? 'refunded' : booking.status
  const paused = stopped[status]
  if (paused) return <div className={styles.stopped}>
    <AdminIcon name="bookings" size={16} />{stages[0][locale]}
    <span /><AdminIcon name="info" size={16} />{paused[locale]}
  </div>

  const current = booking.payment_status === 'awaiting_balance' ? 4 : currentStage[status]
  if (current == null) return null
  return <div className={styles.track}><ol className={styles.timeline} aria-label={locale ? 'Booking progress' : 'مراحل الحجز'}>
    {stages.map((stage, index) => {
      const done = index < current || current === stages.length - 1
      return <li key={stage[1]} data-done={done} aria-current={index === current ? 'step' : undefined}>
        <span>{done && <AdminIcon name="check" size={13} />}</span>
        {stage[locale]}
      </li>
    })}
  </ol></div>
}
