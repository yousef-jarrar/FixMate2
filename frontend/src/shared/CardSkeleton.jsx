import styles from './loading.module.css'

export default function CardSkeleton({ label, count = 3 }) {
  return <div role="status" className={styles.grid}>
    <span className={styles.label}>{label}</span>
    {Array.from({ length: count }, (_, index) => <div key={index} aria-hidden="true" className={styles.placeholder}>
      <span /><span /><span />
    </div>)}
  </div>
}
