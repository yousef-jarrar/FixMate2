import { Link } from 'react-router-dom'
import staticImage from './staticImage'

export default function FixMateBrand({ className, to = '/', size = 34, onClick }) {
  return <Link className={className} to={to} dir="ltr" onClick={onClick}>
    <img src={staticImage('/fixmate/brand-icon.png')} width={size} height={size} alt="" />
    <span>FixMate<span className="fixmate-brand-accent">2</span></span>
  </Link>
}
