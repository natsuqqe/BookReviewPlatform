import type { ReactNode } from 'react'
import { BookOpen, CloudOff, RotateCw } from 'lucide-react'
import { ApiError } from '../api/client'

export function LoadingBooks() {
  return (
    <div role="status" aria-label="Loading books" className="book-grid">
      {[1, 2, 3, 4].map(n => <div className="placeholder" key={n} />)}
    </div>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="status"><BookOpen /><h2>{title}</h2>{children}</div>
}

export function Failure({ error, retry }: { error: Error; retry: () => void }) {
  if (error instanceof ApiError && error.status === 404) {
    return <Empty title="Book not found"><p>This book may have been removed from the catalog.</p></Empty>
  }
  return (
    <div className="status" role="alert">
      <CloudOff />
      <h2>Couldn’t load books</h2>
      <p>{error.message}</p>
      <button className="btn secondary" onClick={retry}><RotateCw size={17} />Try again</button>
    </div>
  )
}
