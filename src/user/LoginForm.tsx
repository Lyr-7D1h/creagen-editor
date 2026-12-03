import { useState } from 'react'
import { User, Lock } from 'lucide-react'
import { Alert } from '@ui/Alert'
import { Button } from '@ui/Button'
import { DialogActions, DialogContent } from '@ui/Dialog'
import { TextField } from '@ui/TextField'
import { Turnstile } from './Turnstile'
import { useCreagenEditor } from '../creagen-editor/CreagenContext'

interface LoginFormProps {
  error: string | null
  message: string | null
  successMessage: string | null
  loading: boolean
  onClose: () => void
  onSubmit: (username: string, password: string, turnstileToken: string) => void
}

export function LoginForm({
  error,
  message,
  successMessage,
  loading,
  onClose,
  onSubmit,
}: LoginFormProps) {
  const turnstileSiteKey = useCreagenEditor().config.turnstileSiteKey
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)

  const isValid =
    username.length >= 3 &&
    username.length <= 32 &&
    password.length >= 8 &&
    password.length <= 128 &&
    turnstileToken != null

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (turnstileToken == null) return
        onSubmit(username, password, turnstileToken)
      }}
    >
      <DialogContent>
        <div className="flex flex-col gap-4 pt-2">
          {message != null && <Alert severity="info">{message}</Alert>}
          {error != null && <Alert severity="error">{error}</Alert>}
          {successMessage != null && (
            <Alert severity="success">{successMessage}</Alert>
          )}
          <TextField
            name="username"
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoFocus
            autoComplete="username"
            startIcon={<User size={16} />}
          />
          <TextField
            name="password"
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            startIcon={<Lock size={16} />}
          />
          {turnstileSiteKey && (
            <Turnstile
              siteKey={turnstileSiteKey}
              onSuccess={setTurnstileToken}
              onExpire={() => setTurnstileToken(null)}
              onError={() => setTurnstileToken(null)}
            />
          )}
        </div>
      </DialogContent>
      <DialogActions>
        <Button variant="text" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading || !isValid}>
          Log in
        </Button>
      </DialogActions>
    </form>
  )
}
