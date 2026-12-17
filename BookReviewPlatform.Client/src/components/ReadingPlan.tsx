import { createContext, useContext, useState, type ReactNode } from 'react'
import { Bookmark, CalendarDays, CheckCheck } from 'lucide-react'
import type { SavedBook } from '../types'
import { useApp } from '../AppContext'
import { Modal } from './Modal'

interface Plan { date: string; finished: boolean }
type Plans = Record<number, Plan>

const ShelfContext = createContext<{
  plans: Plans
  save: (id: number, plan: Plan | null) => void
} | null>(null)

function loadPlans(key: string): Plans {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}')
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved
  } catch { /* Continue without browser storage. */ }
  return {}
}

export function ShelfProvider({ children }: { children: ReactNode }) {
  const { user, notify } = useApp()
  const key = 'folio-shelf-' + (user?.id ?? 'guest')
  const [plans, setPlans] = useState(() => loadPlans(key))
  function save(id: number, plan: Plan | null) {
    const next = { ...plans }
    if (plan) next[id] = plan
    else delete next[id]
    setPlans(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      notify(!plan ? 'Removed from My shelf.' : plans[id] ? 'Reading plan updated.' : 'Saved to My shelf.')
    } catch {
      notify('Storage unavailable. Changes will last until you leave this session.')
    }
  }
  return <ShelfContext.Provider value={{ plans, save }}>{children}</ShelfContext.Provider>
}

export function useShelf() {
  const shelf = useContext(ShelfContext)
  if (!shelf) throw new Error('Missing ShelfProvider')
  return shelf
}

type BookProps = { book: SavedBook }

export function BookmarkButton({ book, compact = false }: BookProps & { compact?: boolean }) {
  const { plans, save } = useShelf()
  const [removing, setRemoving] = useState(false)
  const saved = !!plans[book.id]
  const label = saved ? 'Remove from My shelf' : 'Save to My shelf'
  return (
    <>
      <button className={compact ? 'icon-button bookmark' : 'btn'} aria-pressed={saved}
        aria-label={label + ' – ' + book.title} title={label}
        onClick={() => saved ? setRemoving(true) : save(book.id, { date: '', finished: false })}>
        <Bookmark size={19} fill={saved ? 'currentColor' : 'none'} />
        {!compact && (saved ? 'On My shelf' : 'Save to My shelf')}
      </button>
      {removing && <Modal title="Remove from My shelf?" onClose={() => setRemoving(false)}>
        <div className="form-stack">
          <p>Remove <strong>{book.title}</strong> and its reading plan from this browser?</p>
          <div className="form-actions">
            <button className="btn secondary" onClick={() => setRemoving(false)}>Cancel</button>
            <button className="btn danger" onClick={() => { save(book.id, null); setRemoving(false) }}>Remove</button>
          </div>
        </div>
      </Modal>}
    </>
  )
}

export function PlanButton({ book }: BookProps) {
  const { plans, save } = useShelf()
  const [open, setOpen] = useState(false)
  const plan = plans[book.id]
  const target = plan?.date && new Date(plan.date + 'T12:00:00').toLocaleDateString(undefined, { dateStyle: 'medium' })
  return (
    <>
      <button className="text-button plan-button" onClick={() => setOpen(true)}>
        {plan?.finished ? <CheckCheck size={18} /> : <CalendarDays size={18} />}
        {plan?.finished ? 'Finished' : target ? 'Read by ' + target : 'Plan to read'}
      </button>
      {open && <Modal title="Reading plan" onClose={() => setOpen(false)}>
        <form className="form-stack" onSubmit={event => {
          event.preventDefault()
          const fields = new FormData(event.currentTarget)
          save(book.id, { date: String(fields.get('date')), finished: fields.has('finished') })
          setOpen(false)
        }}>
          <p><strong>{book.title}</strong> will be saved to My shelf in this browser.</p>
          <label className="field">Target finish date (optional)
            <input type="date" name="date" defaultValue={plan?.date} />
          </label>
          <label className="check"><input type="checkbox" name="finished" defaultChecked={plan?.finished} />Finished reading</label>
          <div className="form-actions">
            <button className="text-button" type="reset">Reset</button>
            <button className="btn secondary" type="button" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn">Save plan</button>
          </div>
        </form>
      </Modal>}
    </>
  )
}
