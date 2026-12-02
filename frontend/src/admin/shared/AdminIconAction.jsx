import { Link } from 'react-router-dom'
import AdminIcon from './AdminIcon'
import { useAdminLocale } from '../adminLocale'

export default function AdminIconAction({ icon, label, to, danger, directional, type = 'button', ...props }) {
  const { t } = useAdminLocale()
  const name = t(label)
  const attributes = {
    ...props,
    className: 'admin-icon-button',
    'aria-label': name,
    title: name,
    'data-danger': danger || undefined,
    'data-directional': directional || undefined,
  }
  const content = <AdminIcon name={icon} />

  return to !== undefined
    ? <Link {...attributes} to={to}>{content}</Link>
    : <button {...attributes} type={type}>{content}</button>
}
