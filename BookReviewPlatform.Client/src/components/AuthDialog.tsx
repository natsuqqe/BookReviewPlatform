import { useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { api } from '../api/client'
import type { Session } from '../types'
import { Modal } from './Modal'

export type AuthMode = 'login' | 'register'

interface AuthProps {
  mode: AuthMode
  onClose: () => void
  onSwitch: (mode: AuthMode) => void
  onSuccess: (session: Session) => void
}

export function AuthDialog({ mode, onClose, onSwitch, onSuccess }: AuthProps) {
  const register = mode === 'register'
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email')).trim()
    const password = String(form.get('password'))
    const username = String(form.get('username')).trim()
    if (register && username.length < 3) return setError('Use at least three characters for your username.')
    setBusy(true)
    setError('')
    let created = false
    try {
      if (register) {
        await api.register({ username, email, password })
        created = true
      }
      onSuccess(await api.login({ email, password }))
    } catch (reason) {
      if (created) onSwitch('login')
      setError((created ? 'Account created. Please log in. ' : '') + (reason as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal title={register ? 'Create your account' : 'Welcome back'} onClose={() => !busy && onClose()}>
      <form className="form-stack" onSubmit={submit}>
        {register && <label className="field">Username
          <input name="username" required minLength={3} maxLength={100} autoComplete="username" />
        </label>}
        <label className="field">Email address
          <input type="email" name="email" autoComplete="email" required maxLength={200} />
        </label>
        <div className="field">
          <label htmlFor="auth-password">Password</label>
          <span className="password-field">
            <input id="auth-password" type={visible ? 'text' : 'password'} name="password"
              autoComplete={register ? 'new-password' : 'current-password'}
              required minLength={register ? 8 : undefined} aria-describedby={register ? 'password-hint' : undefined} />
            <button type="button" className="icon-button" onClick={() => setVisible(!visible)}
              aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff /> : <Eye />}</button>
          </span>
          {register && <small id="password-hint">Use at least 8 characters.</small>}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Please wait…' : register ? 'Sign up' : 'Log in'}</button>
        <p className="auth-switch">
          {register ? 'Already a member?' : 'New to Folio?'}{' '}
          <button type="button" className="text-button" disabled={busy}
            onClick={() => { setError(''); setVisible(false); onSwitch(register ? 'login' : 'register') }}>
            {register ? 'Log in' : 'Sign up'}
          </button>
        </p>
      </form>
    </Modal>
  )
}
