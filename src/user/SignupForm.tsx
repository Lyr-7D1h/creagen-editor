import type React from 'react'
import { useState } from 'react'
import { User, Lock } from 'lucide-react'
import { Alert } from '@ui/Alert'
import { Button } from '@ui/Button'
import { DialogActions, DialogContent } from '@ui/Dialog'
import { TextField } from '@ui/TextField'
import { Turnstile } from './Turnstile'
import { useCreagenEditor } from '../creagen-editor/CreagenContext'

interface PasswordStrength {
  score: number
  label: string
  color: 'error' | 'warning' | 'success'
}

const strengthFill: Record<PasswordStrength['color'], string> = {
  error: 'bg-(--color-icon-error)',
  warning: 'bg-(--color-icon-warn)',
  success: 'bg-(--color-icon-success)',
}

const strengthText: Record<PasswordStrength['color'], string> = {
  error: 'text-(--color-icon-error)',
  warning: 'text-(--color-icon-warn)',
  success: 'text-(--color-icon-success)',
}

const usernamePattern = /^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/

function getUsernameError(username: string): string | null {
  if (username.length === 0) return null
  if (username.length < 3) {
    return 'Username must be at least 3 characters'
  }
  if (username.length > 32) {
    return 'Username must be at most 32 characters'
  }
  if (!usernamePattern.test(username)) {
    return 'Username can only contain lowercase letters, numbers, dots, underscores, and hyphens'
  }
  return null
}

function getPasswordStrength(password: string): PasswordStrength {
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  if (score <= 1) return { score: score * 20, label: 'Weak', color: 'error' }
  if (score <= 3) return { score: score * 20, label: 'Fair', color: 'warning' }
  return { score: score * 20, label: 'Strong', color: 'success' }
}

interface SignupFormProps {
  error: string | null
  successMessage: string | null
  loading: boolean
  onClose: () => void
  onSubmit: (username: string, password: string, turnstileToken: string) => void
}

export function SignupForm({
  error,
  successMessage,
  loading,
  onClose,
  onSubmit,
}: SignupFormProps) {
  const turnstileSiteKey =
    useCreagenEditor().config.turnstileSiteKey ?? undefined
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)

  const passwordStrength =
    password.length > 0 ? getPasswordStrength(password) : null
  const passwordMismatch =
    repeatPassword.length > 0 && password !== repeatPassword
  const usernameError = getUsernameError(username)

  const isValid =
    usernamePattern.test(username) &&
    password.length >= 8 &&
    password.length <= 128 &&
    password === repeatPassword &&
    turnstileToken != null

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLocalError(null)
    if (password !== repeatPassword) {
      setLocalError('Passwords do not match')
      return
    }
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters')
      return
    }
    if (turnstileToken == null) return
    onSubmit(username, password, turnstileToken)
  }

  const displayError = localError ?? error

  return (
    <form onSubmit={handleSubmit}>
      <DialogContent>
        <div className="flex flex-col gap-4 pt-2">
          {displayError != null && (
            <Alert severity="error">{displayError}</Alert>
          )}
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
            error={usernameError != null}
            helperText={usernameError ?? undefined}
            startIcon={<User size={16} />}
          />
          <TextField
            name="password"
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
            error={password.length > 0 && password.length < 8}
            helperText={
              password.length > 0 && password.length < 8
                ? 'Password must be at least 8 characters'
                : undefined
            }
            startIcon={<Lock size={16} />}
          />
          {passwordStrength != null && (
            <div className="-mt-2 flex flex-col gap-0.5">
              <div className="h-1.25 overflow-hidden rounded-sm bg-(--color-bg-hover)">
                <div
                  className={`h-full rounded-sm ${strengthFill[passwordStrength.color]}`}
                  style={{ width: `${passwordStrength.score}%` }}
                />
              </div>
              <span
                className={`text-xs ${strengthText[passwordStrength.color]}`}
              >
                {passwordStrength.label}
              </span>
            </div>
          )}
          <TextField
            name="password-repeat"
            label="Repeat password"
            type="password"
            value={repeatPassword}
            onChange={(e) => setRepeatPassword(e.target.value)}
            required
            autoComplete="new-password"
            error={passwordMismatch}
            helperText={passwordMismatch ? 'Passwords do not match' : undefined}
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
          Sign up
        </Button>
      </DialogActions>
    </form>
  )
}
