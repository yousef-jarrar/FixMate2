import styles from './experience.module.css'

export default function EmptyIllustration({ type }) {
  return <svg className={styles.empty} viewBox="0 0 108 78" fill="none" aria-hidden="true">
    <ellipse cx="54" cy="70" rx="42" ry="5" fill="currentColor" opacity=".12" />
    <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      {type === 'booking' ? <>
        <rect x="25" y="15" width="58" height="48" rx="9" />
        <path d="M26 30h56M39 9v13M69 9v13" />
        <path stroke="#eb772d" d="M42 46h24M54 38v16" />
      </> : type === 'bell' ? <>
        <path d="M32 53h44l-6-12V30a16 16 0 0 0-32 0v11zM48 60q6 10 12 0" />
        <path stroke="#eb772d" d="M29 20q-5 5-5 14M79 20q5 5 5 14" />
      </> : <>
      <path d="M20 38 53 9l34 29M28 34v31h51V34" />
      <path d="M44 41h20v24H44zM12 18h10m-5-5v10M91 49h10m-5-5v10" />
      <circle cx="64" cy="30" r="2" />
      </>}
    </g>
  </svg>
}
