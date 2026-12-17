import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { api, setAuth } from './api/client'
import { AuthDialog, type AuthMode } from './components/AuthDialog'
import type { Session, User } from './types'

interface AppState {
  user: User | null
  restoring: boolean
  openAuth: (mode: AuthMode) => void
  logout: () => void
  notify: (message: string) => void
}

const AppContext = createContext<AppState | null>(null)
const sessionKey = 'folio-session'
type Ticket = Pick<Session, 'token' | 'expiresAt'>

function readTicket(): Ticket | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null')
    if (value?.token && Date.parse(value.expiresAt) > Date.now()) return value
    sessionStorage.removeItem(sessionKey)
  } catch { /* Storage is optional for a single visit. */ }
  return null
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ticket, setTicket] = useState(readTicket)
  const [user, setUser] = useState<User | null>(null)
  const [mode, setMode] = useState<AuthMode | null>(null)
  const [toast, setToast] = useState<{ message: string } | null>(null)
  const notify = useCallback((message: string) => setToast({ message }), [])

  const endSession = useCallback((message: string) => {
    setAuth(null)
    try { sessionStorage.removeItem(sessionKey) } catch { /* In-memory session only. */ }
    setTicket(null)
    setUser(null)
    notify(message)
  }, [notify])
  const expire = useCallback(() => endSession('Your session expired. Please log in again.'), [endSession])

  useEffect(() => {
    if (!ticket) return
    setAuth(ticket.token, expire)
    const timer = setTimeout(expire, Date.parse(ticket.expiresAt) - Date.now())
    const controller = new AbortController()
    // Restore the identity and role from the protected endpoint on a reload.
    if (!user) {
      api.me(controller.signal).then(result => {
        if (!controller.signal.aborted) setUser(result)
      }).catch(error => {
        if (!controller.signal.aborted && error.status !== 401) endSession('Could not restore your session. Please log in again.')
      })
    }
    return () => { clearTimeout(timer); controller.abort() }
  }, [ticket, user, expire, endSession])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4200)
    return () => clearTimeout(timer)
  }, [toast])

  function login({ user, token, expiresAt }: Session) {
    const next = { token, expiresAt }
    setAuth(token, expire)
    try { sessionStorage.setItem(sessionKey, JSON.stringify(next)) } catch { /* In-memory session only. */ }
    setTicket(next)
    setUser(user)
    setMode(null)
    notify(`Welcome, ${user.username}!`)
  }

  return (
    <AppContext.Provider value={{
      user, restoring: !!ticket && !user, notify, openAuth: setMode,
      logout: () => endSession('You have logged out.'),
    }}>
      {children}
      {mode && <AuthDialog mode={mode} onClose={() => setMode(null)} onSwitch={setMode} onSuccess={login} />}
      <div role="status" aria-live="polite">
        {toast && <div className="toast">
          {toast.message}
          <button className="icon-button" aria-label="Dismiss notification" onClick={() => setToast(null)}><X /></button>
        </div>}
      </div>
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('Missing AppProvider')
  return context
}
