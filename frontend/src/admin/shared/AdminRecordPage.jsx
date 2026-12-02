import { Link, useLocation } from 'react-router-dom'
import useAdminQuery from '../useAdminQuery'
import AdminRequestStatus from './AdminRequestStatus'

export default function AdminRecordPage({ title, endpoint, back, backLabel, onSessionExpired, children }) {
  const { search } = useLocation()
  const request = useAdminQuery(endpoint, onSessionExpired)

  return (
    <>
      <header className="dashboard-heading">
        <h1>{title}</h1>
        <Link className="admin-record-button" to={{ pathname: back, search }}>{backLabel}</Link>
      </header>
      <AdminRequestStatus request={request} subject="details" />
      {request.data && children(request.data.data, request.retry)}
    </>
  )
}
