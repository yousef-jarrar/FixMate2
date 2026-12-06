import { Link } from 'react-router-dom'
import AdminIcon from './AdminIcon'
import { useAdminLocale } from '../adminLocale'

export default function AdminIconAction({ icon, label, to, danger, directional, showLabel, type = 'button', className, ...props }) {
  const { t } = useAdminLocale()
  const name = t(label)
  const attributes = {
    ...props,
    className: ['admin-icon-button', className].filter(Boolean).join(' '),
    'aria-label': name,
    title: name,
    'data-danger': danger || undefined,
    'data-directional': directional || undefined,
  }
  const content = <><AdminIcon name={icon} />{showLabel && <span>{name}</span>}</>

  return to !== undefined
    ? <Link {...attributes} to={to}>{content}</Link>
    : <button {...attributes} type={type}>{content}</button>
}
