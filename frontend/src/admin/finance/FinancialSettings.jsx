import { useState } from 'react'
import { paymentUrls } from '../../api/payments'
import { bookingAlert } from '../../shared/bookingDialogs'
import { notify } from '../../shared/interactions'
import { useAdminLocale } from '../adminLocale'
import useAdminQuery from '../useAdminQuery'
import useAdminMutation from '../useAdminMutation'
import AdminIcon from '../shared/AdminIcon'
import styles from './financial.module.css'

const url = paymentUrls.bookingSetting('financial')
const cents = value => Math.round(Number(value) * 100)
const share = (value, percent) => Math.round(value * Number(percent) / 100)

export default function FinancialSettings({ onSessionExpired }) {
  const { t, language } = useAdminLocale()
  const query = useAdminQuery(url, onSessionExpired)
  return <div className={styles.page}>
    <header><AdminIcon name="settings" size={28} /><div>
      <h1>{t('Financial settings')}</h1>
      <p>{language === 'ar' ? 'تسري التغييرات على الحجوزات وطلبات الإصلاح السريع الجديدة فقط.' : 'Changes apply only to new bookings and new quick repair requests.'}</p>
    </div></header>
    {query.data ? <Editor initial={query.data} onSessionExpired={onSessionExpired} /> :
      query.status === 'loading' ? <p role="status">{t('Loading.')}</p> :
        <button onClick={query.retry}>{t('Try again')}</button>}
  </div>
}

function Editor({ initial, onSessionExpired }) {
  const { language, t } = useAdminLocale()
  const ar = language === 'ar'
  const [saved, setSaved] = useState(initial)
  const [values, setValues] = useState(initial)
  const [price, setPrice] = useState('40')
  const [quick, setQuick] = useState(true)
  const { run, pending, error, clearError } = useAdminMutation(onSessionExpired)
  const currency = new Intl.NumberFormat(language + '-JO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const money = n => currency.format(n / 100) + ' ' + t('JOD')
  const changed = Object.keys(values).some(key => String(values[key]) !== String(saved[key]))
  const valid = (value, min, max, factor = 1) => value !== '' && value != null && value >= min && value <= max &&
    Math.abs(value * factor - Math.round(value * factor)) < 0.000001
  const ready = valid(values.deposit_percentage, 1, 100) && valid(values.service_commission, 0, 100) &&
    valid(values.rapid_commission, 0, 100) && valid(values.rapid_fee, 0, 99999, 100)
  const service = cents(price)
  const fee = quick ? cents(values.rapid_fee) : 0
  const total = service + fee
  const deposit = share(total, values.deposit_percentage)
  const serviceCut = share(service, values.service_commission)
  const feeCut = share(fee, values.rapid_commission)
  const platform = serviceCut + feeCut
  const technician = total - platform
  const rows = [
    [ar ? 'الخدمة' : 'Service', service - serviceCut, serviceCut],
    ...(quick ? [[ar ? 'رسوم السرعة' : 'Rush fee', fee - feeCut, feeCut]] : []),
    [ar ? 'الإجمالي' : 'Total', technician, platform],
  ]

  function field(key, title, min = 0, max = 100, step = 1) {
    const input = { min, max, step, value: values[key] ?? '', disabled: pending, onChange: event => {
      setValues({ ...values, [key]: event.target.value })
      clearError()
    } }
    return <div className={styles.field}>
      <label htmlFor={key}>{title}</label>
      <input id={key} type="number" required {...input} />
      {key.endsWith('commission') && <>
        <input aria-label={title} type="range" {...input} />
        <small>{ar ? 'حصة الفني' : 'Technician share'} · {valid(input.value, 0, 100) ? (100 - input.value) + '%' : '—'}</small>
      </>}
    </div>
  }

  async function save(event) {
    event.preventDefault()
    if (!changed || !ready || pending) return
    const { isConfirmed } = await bookingAlert({
      titleText: ar ? 'تأكيد الإعدادات المالية' : 'Confirm financial settings',
      text: (ar ? 'عمولة الخدمة ' : 'Service commission ') + values.service_commission + '% · ' +
        (ar ? 'عمولة السرعة ' : 'Rush commission ') + values.rapid_commission + '% · ' +
        (ar ? 'رسوم السرعة ' : 'Rush fee ') + money(cents(values.rapid_fee)) + ' · ' +
        (ar ? 'العربون ' : 'Deposit ') + values.deposit_percentage + '%',
      showCancelButton: true, focusCancel: true, confirmButtonText: t('Save changes'), cancelButtonText: t('Cancel'),
    })
    if (!isConfirmed) return
    const result = await run({ url, method: 'put', data: values, failureMessage: ar ? 'تعذّر حفظ التغييرات' : 'Could not save changes.' })
    if (result.ok) {
      setSaved(values)
      notify(ar ? 'تم حفظ الإعدادات المالية' : 'Financial settings saved')
    }
  }

  return <div className={styles.layout}>
    <form onSubmit={save}>
      <section>
        <h2><AdminIcon name="bookings" />{ar ? 'الحجز والخدمة' : 'Booking and service'}</h2>
        {field('deposit_percentage', ar ? 'العربون من إجمالي الحجز (%)' : 'Deposit on booking total (%)', 1)}
        {field('service_commission', ar ? 'عمولة المنصة من سعر الخدمة (%)' : 'Platform commission on service (%)')}
      </section>
      <section>
        <h2><AdminIcon name="tool" />{t('Quick repair')}</h2>
        {field('rapid_fee', ar ? 'رسوم الإصلاح السريع (د.أ)' : 'Quick repair fee (JOD)', 0, 99999, .01)}
        {field('rapid_commission', ar ? 'حصة المنصة من رسوم السرعة (%)' : 'Platform share of rush fee (%)')}
      </section>
      {error && <p role="alert">{error}</p>}
      <footer>
        <button disabled={!changed || pending || !ready} type="submit"><AdminIcon name="save" />{t(pending ? 'Saving.' : 'Save changes')}</button>
        <button type="button" disabled={pending || !changed} onClick={() => { setValues(saved); clearError() }}>{ar ? 'تراجع' : 'Reset'}</button>
      </footer>
    </form>
    <section className={styles.preview}>
      <h2><AdminIcon name="wallet" />{ar ? 'معاينة توزيع الأرباح' : 'Earnings preview'}</h2>
      <div className={styles.switcher}>{[true, false].map(mode =>
        <button key={String(mode)} aria-pressed={quick === mode} onClick={() => setQuick(mode)}>
          {mode ? t('Quick repair') : ar ? 'حجز عادي' : 'Regular booking'}
        </button>)}</div>
      <div className={styles.field}>
        <label htmlFor="sample">{ar ? 'سعر الخدمة للمعاينة (د.أ)' : 'Preview service price (JOD)'}</label>
        <input id="sample" type="number" min="0.01" step=".01" max="99999" value={price} onChange={e => setPrice(e.target.value)} />
      </div>
      {ready && valid(price, .01, 99999, 100) ? <div aria-live="polite">
        <div className={styles.chart}>
          <div className={styles.ring} aria-hidden="true" style={{ '--cut': platform / total * 100 + '%' }}>
            <bdi>{currency.format(total / 100)}</bdi>
          </div>
          <div><small>{ar ? 'إجمالي الحجز' : 'Booking total'}</small><strong>{money(total)}</strong>
            <p>{ar ? 'العربون' : 'Deposit'} · <bdi>{money(deposit)}</bdi></p>
            <p>{ar ? 'المتبقي' : 'Balance'} · <bdi>{money(total - deposit)}</bdi></p>
          </div>
        </div>
        <table><thead><tr><th>{ar ? 'البند' : 'Item'}</th><th>{ar ? 'الفني' : 'Technician'}</th><th>{ar ? 'المنصة' : 'Platform'}</th></tr></thead>
          <tbody>{rows.map(([label, net, cut]) => <tr key={label}><th>{label}</th><td><bdi>{money(net)}</bdi></td><td><bdi>{money(cut)}</bdi></td></tr>)}</tbody>
        </table>
      </div> : <p role="status">{ar ? 'أدخل مبالغ صحيحة ونسبًا ضمن الحدود لعرض الحساب.' : 'Enter valid amounts and percentages to preview.'}</p>}
    </section>
  </div>
}
