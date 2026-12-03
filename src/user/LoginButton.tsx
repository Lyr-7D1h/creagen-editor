import { LogIn, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useCreagenEditor } from '../creagen-editor/CreagenContext'
import { logger } from '../logs/logger'
import type { RemoteClientStorage } from '../storage/RemoteClientStorage'
import { Button } from '@ui/Button'
import { AccountModal } from './AccountModal'
import { LoginModal } from './LoginModal'

export function LoginButton() {
  const [open, setOpen] = useState(false)

  const [initialMode, setInitialMode] = useState<'login' | 'signup'>('login')

  const storage = useCreagenEditor().storage as RemoteClientStorage
  const user = storage.user

  function handleLogout() {
    storage.logout().catch(logger.error)
  }

  function openWithMode(mode: 'login' | 'signup') {
    setInitialMode(mode)
    setOpen(true)
  }

  return (
    <div className="flex min-w-0 items-center">
      <Button
        variant="text"
        size="xs"
        onClick={() => (user ? setOpen(true) : openWithMode('login'))}
        className="mr-1"
        startIcon={user ? undefined : <LogIn />}
      >
        {user?.username.toUpperCase() ?? 'LOGIN'}
      </Button>
      {!user && (
        <Button
          variant="text"
          color="inherit"
          size="xs"
          onClick={() => openWithMode('signup')}
          startIcon={<UserPlus />}
        >
          SIGN UP
        </Button>
      )}
      {user ? (
        <AccountModal
          open={open}
          onClose={() => setOpen(false)}
          username={user.username}
          onLogout={handleLogout}
        />
      ) : (
        <LoginModal
          open={open}
          onClose={() => setOpen(false)}
          login={storage.login.bind(storage)}
          initialMode={initialMode}
        />
      )}
    </div>
  )
}
