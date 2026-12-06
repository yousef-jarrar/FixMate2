import { useId } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useSiteLanguage from '../shared/useSiteLanguage'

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
  const steps = result.repair_steps ?? result.solutions

  return <section className="diagnosis-card diagnosis-analysis" aria-labelledby={headingId}>
    <div className="diagnosis-problem">
      <div>
        <p className="diagnosis-kicker"><AdminIcon name="sparkles" size={16} /> {t('Full problem description')}</p>
        <h2 id={headingId} tabIndex={-1} dir="auto">{result.problem}</h2>
        <p className="diagnosis-analysis-text" dir="auto">{result.analysis}</p>
      </div>
      <div className="diagnosis-metrics">
        <section className="diagnosis-estimate">
          <h3><AdminIcon name="wallet" size={16} />{t(publishedRange && hasEstimate ? 'Price range of matching offers' : 'Initial estimated cost')}</h3>
          {hasEstimate
            ? <strong><bdi>{currency.format(result.cost_min)}{result.cost_min !== result.cost_max && ` – ${currency.format(result.cost_max)}`}</bdi></strong>
            : <p>{t('An estimated cost is unavailable.')}</p>}
        </section>
        <section className="diagnosis-confidence">
          <h3>{t('Diagnosis confidence')}</h3>
          <strong>{result.confidence ? t(result.confidence) : t('Not rated')}</strong>
        </section>
      </div>
    </div>
    <section className="diagnosis-plan">
      <h3><AdminIcon name="tool" size={16} />{t('Recommended repair steps')}</h3>
      {steps.length > 0
        ? <ol>{steps.map((step, index) => <li key={index} dir="auto">{step}</li>)}</ol>
        : <p>{t('No repair steps are available for this diagnosis.')}</p>}
    </section>
    <details className="diagnosis-reported">
      <summary>{t('Diagnosis details')}</summary>
      {result.reported_problem && <p><strong>{t('Your description')}</strong> <bdi>{result.reported_problem}</bdi></p>}
      <p dir={result.confidence_reason ? 'auto' : undefined}>{result.confidence_reason || t('A technician visit can confirm the cause.')}</p>
      {hasEstimate && <p>{t(publishedRange ? 'This range reflects published offers. The repair price depends on the inspection.'
        : 'The final cost depends on the inspection and parts required.')}</p>}
    </details>
  </section>
}

export function DiagnosisOffers({ result, preliminary, pending, children }) {
  const { t, language } = useSiteLanguage()
  const offersHeading = useId()
  const locale = language === 'ar' ? 'ar-JO' : 'en-JO'
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'JOD', minimumFractionDigits: 0, maximumFractionDigits: 3 })
  const distance = new Intl.NumberFormat(locale, { style: 'unit', unit: 'kilometer' })
  const byDistance = result.offers.some(offer => offer.distance_km != null)
  const location = [result.neighborhood, result.visit_area].filter(Boolean).join(' · ')

  return <section className="diagnosis-card diagnosis-matches" aria-labelledby={offersHeading}>
      <div className="diagnosis-matches-heading">
        <div><h3 id={offersHeading}>{t(location || byDistance ? 'Nearest matching technicians' : 'Matching technicians')}</h3>
          {preliminary && result.offers.length > 0 && <p>{t('Preliminary matches based on your description.')}</p>}
          <p>{t(byDistance ? 'Distances are estimated from the pin you placed.' : location
            ? 'Technicians covering the selected neighborhood appear first. Pin the visit location to compare distances.'
            : 'Matches are based on the diagnosed service.')}</p>
        </div>
        {location && <span className="diagnosis-location"><AdminIcon name="pin" size={17} /><bdi>{location}</bdi></span>}
      </div>
      {children}
      {result.offers.length > 0 ? <ul className="diagnosis-offers">
        {result.offers.map(offer => <li key={offer.id} className="diagnosis-offer">
          <div className="diagnosis-offer-person"><span className="diagnosis-icon"><AdminIcon name="users" /></span>
            <div><Link to={offer.technician_url} dir="auto">{offer.technician}</Link><p dir="auto">{offer.name}</p></div>
          </div>
          <div className="diagnosis-offer-pricing"><span>{t('Published offer price')}</span>
            <strong><bdi>{currency.format(Number(offer.price))}</bdi></strong>
          </div>
          {priceLabels[offer.price_match] && <span className="diagnosis-price-match" data-price-match={offer.price_match}>{t(priceLabels[offer.price_match])}</span>}
          {offer.coverage_match && <p className="diagnosis-offer-distance"><AdminIcon name="pin" size={16} />
            {t(offer.coverage_match === 'neighborhood' ? 'Covers your neighborhood' : 'Covers your selected area')}
          </p>}
          {offer.distance_km != null && <p className="diagnosis-offer-distance"><AdminIcon name="pin" size={16} />
            {offer.distance_km === 0 ? t('Less than 1 km') : <>{t('Approx.')} <bdi>{distance.format(offer.distance_km)}</bdi></>}
          </p>}
          <Link className="site-button" to={'/services/' + offer.id + '/book'}>{t('Book a visit')}</Link>
        </li>)}
      </ul> : <div className="diagnosis-empty">
        <p>{t(pending ? 'No immediate matches. The AI will look for the right service.'
          : preliminary ? 'No published offer matches your description in the selected area.'
            : location ? 'No published offer matches this diagnosis in the selected area.' : 'No offer matches the diagnosis.')}</p>
        {!pending && <Link className="site-text-link" to="/services">{t('Browse services')}</Link>}
      </div>}
    </section>
}
