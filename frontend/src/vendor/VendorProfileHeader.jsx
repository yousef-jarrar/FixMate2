import useSiteLanguage from '../shared/useSiteLanguage'

export function VendorAvatar({ profile, src = profile.photo_url ?? profile.profile_photo_url }) {
  const initials = [profile.first_name, profile.last_name].map(part => Array.from(part || '')[0]).join('').toLocaleUpperCase()
  return <span className="technician-account-avatar" aria-hidden="true">
    {src ? <img src={src} alt="" /> : initials}
  </span>
}

export default function VendorProfileHeader({ profile, title, children }) {
  const { t } = useSiteLanguage()
  return <header className="technician-account-hero">
    <div className="technician-account-identity">
      <VendorAvatar profile={profile} />
      <div className="technician-account-names">
        <h1>{t(title)}</h1>
        <p dir="auto">{profile.first_name} {profile.last_name}</p>
      </div>
    </div>
    {children}
  </header>
}
