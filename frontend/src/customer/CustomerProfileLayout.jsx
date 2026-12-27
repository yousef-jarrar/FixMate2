import { Suspense, useRef, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import AdminIcon from '../admin/shared/AdminIcon'
import useAuth from '../useAuth'
import useSiteLanguage from '../shared/useSiteLanguage'
import { profileUrls } from '../api/profiles'
import useAdminQuery from '../admin/useAdminQuery'
import RouteLoading from '../shared/RouteLoading'
import CustomerQueryState from './CustomerQueryState'
import ProfileForm, { PasswordForm } from './ProfileForm'
import checkoutStyles from './checkout.module.css'
import siteStyles from '../site/site.module.css'
import styles from './profile.module.css'

const tabs = [
  ['Overview', '/profile', 'overview'],
  ['My bookings', '/profile/bookings', 'bookings'],
  ['Favorites', '/profile/favorites', 'heart'],
  ['Messages', '/profile/messages', 'messages'],
  ['Notifications', '/profile/notifications', 'bell'],
]

export default function CustomerProfileLayout() {
  const { user, expireSession, handleSignOut, busy } = useAuth()
  const { t, language } = useSiteLanguage()
  const profile = useAdminQuery(profileUrls.customer, expireSession)
  const [saved, setSaved] = useState(null)
  const [panel, setPanel] = useState('')
  const [feedback, setFeedback] = useState('')
  const drawer = useRef(null)
  const details = saved ?? profile.data?.data
  const account = details ?? user
  const photo = details?.photo_url ?? user.profile_photo_url
  const fields = [account.first_name, account.last_name, account.email, account.phone, account.location, account.area, photo]
  const completion = Math.round(100 * fields.filter(value => String(value ?? '').trim()).length / fields.length)
  const joined = account.joined_at && new Date(account.joined_at).toLocaleDateString(language + '-JO', {
    timeZone: 'Asia/Amman', month: 'long', year: 'numeric',
  })

  function open(title) {
    setFeedback('')
    setPanel(title)
    drawer.current.showModal()
  }

  function done(updated) {
    if (updated) setSaved(updated)
    setFeedback(updated ? 'Profile updated.' : 'Password changed.')
    drawer.current.close()
  }

  return <section className={siteStyles['site-wrap'] + ' ' + styles.page}>
    <header className={styles.banner}>
      <button className={styles.avatar} style={details ? { '--completion': completion + '%' } : undefined} onClick={() => open('Edit profile')} aria-label={t('Profile photo')}>
        {photo ? <img src={photo} alt="" /> : account.first_name[0]}
        <span><AdminIcon name="image" size={16} /></span>
      </button>
      <div className={styles.identity}>
        <h1><bdi>{account.first_name} {account.last_name}</bdi></h1>
        <div><bdi dir="ltr">{account.email}</bdi>{account.phone && <bdi dir="ltr">{account.phone}</bdi>}</div>
        {details && <small>{language === 'ar' ? 'اكتمال الملف الشخصي' : 'Profile completion'} · {completion}%</small>}
        {joined && <small>{t('Member since')} {joined}</small>}
      </div>
      <button className={styles.edit} onClick={() => open('Edit profile')}><AdminIcon name="edit" size={17} />{t('Edit profile')}</button>
    </header>
    <nav className={styles.tabs} aria-label={t('My profile')}>
      {tabs.map(([label, path, icon]) => <NavLink key={path} to={path} end={path === '/profile'}>
        <AdminIcon name={icon} size={18} />{t(label)}
      </NavLink>)}
      <button onClick={() => open('Settings')}><AdminIcon name="settings" size={18} />{t('Settings')}</button>
    </nav>
    {feedback && <p role="status">{t(feedback)}</p>}
    <div className={checkoutStyles['site-workspace'] + ' ' + siteStyles['site-workspace']}>
      <Suspense fallback={<RouteLoading />}><Outlet /></Suspense>
    </div>
    <dialog ref={drawer} className={styles.drawer} aria-labelledby="profile-title" onClose={event => { if (!event.currentTarget.open) setPanel('') }}>
      <header><h2 id="profile-title">{t(panel)}</h2>
        <button aria-label={t('Close')} onClick={() => drawer.current.close()}><AdminIcon name="close" /></button>
      </header>
      {panel === 'Settings' && <div className={styles.menu}>
        <button onClick={() => open('Edit profile')}><AdminIcon name="edit" />{t('Edit profile')}</button>
        <button onClick={() => open('Change password')}><AdminIcon name="settings" />{t('Change password')}</button>
        <button onClick={handleSignOut} disabled={busy}><AdminIcon name="logout" />{t('Sign out')}</button>
      </div>}
      {panel === 'Edit profile' && <>
        <CustomerQueryState query={profile} loading="Loading account details." error="Could not load account details." />
        {details && <ProfileForm profile={details} onSaved={done} />}
      </>}
      {panel === 'Change password' && <PasswordForm onSaved={done} />}
    </dialog>
  </section>
}
