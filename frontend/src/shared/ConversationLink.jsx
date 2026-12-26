import { Link } from 'react-router-dom'
import { accountKey, useReadNotificationsMutation } from '../store/accountApi'
import useAuth from '../useAuth'

export default function ConversationLink({ notice, children, ...props }) {
  const { user } = useAuth()
  const [markRead] = useReadNotificationsMutation()
  function open() {
    if (!notice.is_read) markRead({ account: accountKey(user), admin: user.role === 'admin', notification: notice.id })
  }
  return <Link {...props} to={notice.conversation_path} onClick={open}>{children}</Link>
}
