import styles from './experience.module.css'

export default function EmptyIllustration() {
  return <svg className={styles.empty} viewBox="0 0 108 78" fill="none" aria-hidden="true">
    <ellipse cx="54" cy="70" rx="42" ry="5" fill="currentColor" opacity=".12" />
    <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 38 53 9l34 29M28 34v31h51V34" />
      <path d="M44 41h20v24H44zM12 18h10m-5-5v10M91 49h10m-5-5v10" />
      <circle cx="64" cy="30" r="2" />
    </g>
  </svg>
}
