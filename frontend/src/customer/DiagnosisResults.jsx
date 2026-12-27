import quickRepairStyles from './quick-repair.module.css'
import { useId } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'
import useVisitDraft from './useVisitDraft'
import diagnosisStyles from '../site/diagnosis.module.css'
import siteStyles from '../site/site.module.css'
import techniciansStyles from '../site/technicians.module.css'

const priceLabels = {
  within: 'Within the estimated range',
  below: 'Below the estimated range',
  above: 'Above the estimated range',
}

export default function DiagnosisResults({ result, headingId }) {
  const { t, language } = useSiteLanguage()
  const locale = language === 'ar' ? 'ar-JO' : 'en-JO'
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'JOD', minimumFractionDigits: 0, maximumFractionDigits: 3 })
  const hasEstimate = result.cost_min != null && result.cost_max != null
  const publishedRange = result.estimate_source === 'offers'
  const steps = result.repair_steps ?? result.solutions ?? []

  return <section className={`${diagnosisStyles['diagnosis-card']} ${diagnosisStyles['diagnosis-analysis']}`} aria-labelledby={headingId}>
    <ol className={diagnosisStyles.journey}>
      {(language === 'ar' ? ['التشخيص', 'اختيار الفني', 'الحجز'] : ['Diagnosis', 'Choose a technician', 'Booking']).map((text, i) =>
        <li key={text} aria-current={i === 0 ? 'step' : undefined}><span>{i ? (i+1).toLocaleString(locale) : '✓'}</span>{text}</li>)}
    </ol>
    <div className={diagnosisStyles['diagnosis-problem']}>
      <div>
        <p className={diagnosisStyles['diagnosis-kicker']}><AdminIcon name="sparkles" size={16} /> {t(result.analysis_source === 'catalog' ? 'Preliminary review' : 'Initial assessment')}</p>
        <h2 id={headingId} tabIndex={-1} dir="auto">{result.problem}</h2>
        <p className={diagnosisStyles['diagnosis-analysis-text']} dir="auto">{result.analysis}</p>
      </div>
      <section className={diagnosisStyles['diagnosis-estimate']}>
        <h3><AdminIcon name="wallet" size={20} />{t(publishedRange && hasEstimate ? 'Price range of matching offers' : 'Initial estimated cost')}</h3>
        {hasEstimate && Number(result.cost_max) > Number(result.cost_min) && <div className={diagnosisStyles.range} aria-hidden="true">
          <span style={{ marginInlineStart: Number(result.cost_min) / Number(result.cost_max) * 100 + '%' }} />
        </div>}
        {hasEstimate
          ? <strong><bdi>{currency.format(result.cost_min)}{Number(result.cost_min) !== Number(result.cost_max) && ` – ${currency.format(result.cost_max)}`}</bdi></strong>
          : <p>{t('An estimated cost is unavailable.')}</p>}
      </section>
    </div>
    <section className={diagnosisStyles['diagnosis-plan']}>
      <h3><AdminIcon name="tool" size={16} />{t('Recommended repair steps')}</h3>
      {steps.length > 0
        ? <ol>{steps.map((step, index) => <li key={index} style={{ animationDelay: Math.min(index, 5) * 70 + 'ms' }}><span aria-hidden="true">{(index + 1).toLocaleString(locale)}</span><bdi>{step}</bdi></li>)}</ol>
        : <p>{t('No repair steps are available for this diagnosis.')}</p>}
    </section>
    <details className={diagnosisStyles['diagnosis-reported']}>
      <summary>{t('Diagnosis details')}</summary>
      {result.reported_problem && <p><strong>{t('Your description')}</strong> <bdi>{result.reported_problem}</bdi></p>}
      <p>{t('A technician visit can confirm the cause.')}</p>
      {hasEstimate && <p>{t(publishedRange ? 'This range reflects published offers. The repair price depends on the inspection.'
        : 'The final cost depends on the inspection and parts required.')}</p>}
    </details>
  </section>
}

export function DiagnosisOffers({ result, visit, preliminary, pending, children }) {
  const { t, language } = useSiteLanguage()
  const offersHeading = useId()
  const { selectVisit } = useVisitDraft()
  const locale = language === 'ar' ? 'ar-JO' : 'en-JO'
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'JOD', minimumFractionDigits: 0, maximumFractionDigits: 3 })
  const distance = new Intl.NumberFormat(locale, { style: 'unit', unit: 'kilometer' })
  const byDistance = result.offers.some(offer => offer.distance_km != null)
  const location = [result.neighborhood, result.visit_area].filter(Boolean).join(' · ')

  return <section className={`${diagnosisStyles['diagnosis-card']} ${diagnosisStyles.matches}`} aria-labelledby={offersHeading}>
      <div className={diagnosisStyles['diagnosis-matches-heading']}>
        <div><h3 id={offersHeading}>{t(byDistance ? 'Nearest matching technicians' : 'Matching technicians')}</h3>
          {preliminary && result.offers.length > 0 && <p>{t('Preliminary matches based on your description.')}</p>}
          <p>{t(byDistance ? 'Distances are estimated from the pin you placed.' : location
            ? 'Technicians covering the selected neighborhood appear first. Pin the visit location to compare distances.'
            : 'Matches are based on the diagnosed service.')}</p>
        </div>
        {location && <span className={diagnosisStyles['diagnosis-location']}><AdminIcon name="pin" size={17} /><bdi>{location}</bdi></span>}
      </div>
      {children}
      {result.offers.length > 0 ? <ul className={diagnosisStyles['diagnosis-offers']}>
        {result.offers.map(offer => <li key={offer.id} className={diagnosisStyles['diagnosis-offer']}>
          <div className={diagnosisStyles['diagnosis-offer-person']}><span className={diagnosisStyles.avatar} aria-hidden="true">{offer.technician?.trim().charAt(0) || <AdminIcon name="users" />}</span>
            <div><Link to={offer.technician_url} dir="auto">{offer.technician}</Link><p dir="auto">{offer.name}</p></div>
          </div>
          <div className={diagnosisStyles.meta}>
            <div className={diagnosisStyles['diagnosis-offer-pricing']}><span>{t('Published offer price')}</span>
              <strong><bdi>{currency.format(Number(offer.price))}</bdi></strong>
            </div>
            {priceLabels[offer.price_match] && <span className={diagnosisStyles['diagnosis-price-match']} data-price-match={offer.price_match}>{t(priceLabels[offer.price_match])}</span>}
          </div>
          <div className={diagnosisStyles.coverage}>
            {offer.coverage_match && <p className={diagnosisStyles['diagnosis-offer-distance']}><AdminIcon name="pin" size={16} />
              {t(offer.coverage_match === 'neighborhood' ? 'Covers your neighborhood' : 'Covers your selected area')}
            </p>}
            {offer.distance_km != null && <p className={diagnosisStyles['diagnosis-offer-distance']}><AdminIcon name="pin" size={16} />
              {offer.distance_km === 0 ? t('Less than 1 km') : <>{t('Approx.')} <bdi>{distance.format(offer.distance_km)}</bdi></>}
            </p>}
          </div>
          <div className={diagnosisStyles['diagnosis-booking-actions']}>
            <Link className={siteStyles['site-button']} data-site-button="" to={'/services/' + offer.id + '/book'} state={visit} onClick={event => selectVisit(event, offer.id, visit)}><AdminIcon name="bookings" size={17} />{t('Book a visit')}</Link>
            {!pending && <Link className={quickRepairStyles['quick-entry']} aria-label={t('Request quick repair with this technician') + ' ' + offer.technician} to={'/nearby?offer=' + offer.id} state={visit} onClick={event => selectVisit(event, offer.id, visit)}>
              <AdminIcon name="tool" size={18} />
              {t('Quick repair')}
            </Link>}
          </div>
        </li>)}
      </ul> : <div className={diagnosisStyles['diagnosis-empty']}>
        <p>{t(pending ? 'No immediate matches. The AI will look for the right service.'
          : preliminary ? 'No published offer matches your description in the selected area.'
            : location ? 'No published offer matches this diagnosis in the selected area.' : 'No offer matches the diagnosis.')}</p>
        {!pending && <Link className={`${siteStyles['site-text-link']} ${techniciansStyles['site-text-link']}`} to="/services">{t('Browse services')}</Link>}
      </div>}
    </section>
}
