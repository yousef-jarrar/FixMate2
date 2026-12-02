import { useAdminLocale } from '../adminLocale'
import AdminIconAction from '../shared/AdminIconAction'
import { useState } from 'react'
import useAdminMutation from '../useAdminMutation'

export default function BookingDepositSettings({ percentage, onSessionExpired }) {
  const { t } = useAdminLocale()
  const [value, setValue] = useState(percentage ?? '')
  const [saved, setSaved] = useState(false)
  const { run, pending, error, clearError } = useAdminMutation(onSessionExpired)

  async function save(event) {
    event.preventDefault()
    setSaved(false)
    const result = await run({
      method: 'put',
      url: '/api/admin/booking-settings/deposit',
      data: { deposit_percentage: Number(value) },
      failureMessage: t('Could not save the deposit percentage. Try again.'),
      field: 'deposit_percentage',
    })
    setSaved(result.ok)
  }

  return (
    <section className="dashboard-panel booking-deposit" aria-labelledby="booking-deposit-title">
      <div>
        <h2 id="booking-deposit-title">{t('Deposit settings')}</h2>
        <p id="booking-deposit-help">{t('Applies to new bookings.')}</p>
      </div>
      <form onSubmit={save} aria-busy={pending}>
        <div className="bookings-field">
          <label htmlFor="booking-deposit-percentage">{t('Deposit percentage (%)')}</label>
          <input
            id="booking-deposit-percentage"
            type="number"
            min="1"
            max="100"
            step="1"
            required
            value={value}
            disabled={pending}
            aria-describedby="booking-deposit-help"
            onChange={event => {
              setValue(event.target.value)
              setSaved(false)
              clearError()
            }}
          />
        </div>
        <AdminIconAction icon="save" label={pending ? "Saving." : "Save deposit"} type="submit" disabled={pending} />
      </form>
      {saved && <p role="status">{t('Deposit percentage saved.')}</p>}
      {error && <p role="alert" dir="auto">{error}</p>}
    </section>
  )
}
