import checkoutStyles from './checkout.module.css'
import siteStyles from '../site/site.module.css'
import { Suspense, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import { profileUrls } from '../api/profiles'
import useAdminQuery from '../admin/useAdminQuery'
import RouteLoading from '../shared/RouteLoading'

const tabs = [
  ['Account details', '/profile', 'users'],
  ['My bookings', '/profile/bookings', 'bookings'],
  ['Favorites', '/profile/favorites', 'reviews'],
  ['Notifications', '/profile/notifications', 'bell'],
  ['Messages', '/profile/messages', 'messages'],
]

export default function CustomerProfileLayout() {
  const { user, expireSession } = useAuth()
  const { t } = useSiteLanguage()
  const profile = useAdminQuery(profileUrls.customer, expireSession)
  const [savedProfile, setSavedProfile] = useState(null)
  const photo = savedProfile?.photo_url ?? user.profile_photo_url ?? profile.latestData?.data.photo_url
  return <section className={`${siteStyles['site-wrap']} ${siteStyles['site-section']}`}>
    <header className={siteStyles['site-profile-banner']}>
      {photo ? <img src={photo} alt="" /> : <span className={siteStyles['site-profile-initial']} aria-hidden="true">{user.first_name[0]}</span>}
      <div><p>{t('My profile')}</p><h1 dir="auto">{user.first_name} {user.last_name}</h1></div>
    </header>
    <div className={siteStyles['site-profile-layout']}>
      <nav className={siteStyles['site-profile-nav']} aria-label={t('My profile')}>
        {tabs.map(([label, path, icon]) => <NavLink key={path} to={path} end>
          <AdminIcon name={icon} size={18} />{t(label)}
        </NavLink>)}
      </nav>
      <div className={`${checkoutStyles['site-workspace']} ${siteStyles['site-workspace']}`}>
        <Suspense fallback={<RouteLoading />}><Outlet context={{ profile, savedProfile, setSavedProfile }} /></Suspense>
      </div>
    </div>
  </section>
}
