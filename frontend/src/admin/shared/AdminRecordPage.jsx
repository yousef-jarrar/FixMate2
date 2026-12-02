import { useAdminLocale } from '../adminLocale'
import AdminIconAction from './AdminIconAction'
import { useLocation } from 'react-router-dom'
import useAdminQuery from '../useAdminQuery'
import AdminRequestStatus from './AdminRequestStatus'

export default function AdminRecordPage({ title, endpoint, back, backLabel, onSessionExpired, children }) {
  const { t } = useAdminLocale()
  const { search } = useLocation()
  const request = useAdminQuery(endpoint, onSessionExpired)

  return (
    <>
      <header className="dashboard-heading">
        <h1>{title}</h1>
        <AdminIconAction icon="back" label={backLabel} directional to={{ pathname: back, search }} />
      </header>
      <AdminRequestStatus request={request} subject={t('details')} />
      {request.data && children(request.data.data, request.retry)}
    </>
  )
}
