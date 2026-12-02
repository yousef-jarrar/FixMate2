export default function AdminRequestStatus({ request, subject }) {
  const { status, httpStatus, errors, retry } = request

  if (status === 'loading') return <p className="dashboard-message" role="status">Loading {subject}.</p>
  if (status === 'forbidden') return <p className="dashboard-message" role="alert">Administrator access is required.</p>
  if (status !== 'error') return null

  return (
    <div className="dashboard-message" role="alert">
      {errors ? (
        <ul>{Object.entries(errors).map(([field, messages]) => <li key={field} dir="auto">{messages.join(' ')}</li>)}</ul>
      ) : (
        <>
          <p>{httpStatus === 404 ? 'Record not found.' : `Could not load ${subject}.`}</p>
          {httpStatus !== 404 && <button type="button" onClick={retry}>Try again</button>}
        </>
      )}
    </div>
  )
}
