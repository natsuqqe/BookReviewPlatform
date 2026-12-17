import { useLayoutEffect, useRef, useState } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { BookMarked, BookOpen, MessagesSquare } from 'lucide-react'
import { Header, Footer } from './components/Navigation'
import { Modal } from './components/Modal'
import { ShelfProvider } from './components/ReadingPlan'
import { useApp } from './AppContext'
import { Home } from './pages/Home'
import { Catalog } from './pages/Catalog'
import { Details } from './pages/Details'
import { Shelf } from './pages/Shelf'

export function App() {
  const [about, setAbout] = useState(false)
  const { pathname, search } = useLocation()
  const { user, restoring } = useApp()
  const previous = useRef({ pathname, search })
  useLayoutEffect(() => {
    const from = previous.current
    previous.current = { pathname, search }
    // Keep initial page loads and same-document anchors under browser control.
    if (pathname === from.pathname && search === from.search) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (pathname === from.pathname && document.activeElement?.closest('.filters')) return
    const results = pathname === from.pathname && document.getElementById('catalog-results')
    const target = results || document.getElementById('content')
    target?.focus({ preventScroll: true })
  }, [pathname, search])

  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <Header openAbout={() => setAbout(true)} />
      <main className="wrap" id="content" tabIndex={-1}>
        {restoring ? <><title>Restoring session · Folio</title><p className="status" role="status">Restoring your session…</p></> :
          <ShelfProvider key={user?.id ?? 'guest'}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/catalog" element={<Catalog />} />
              <Route path="/books/:id" element={<Details />} />
              <Route path="/shelf" element={<Shelf />} />
              <Route path="*" element={<div className="status">
                <title>Page not found · Folio</title>
                <h1>Page not found</h1>
                <Link className="btn" to="/">Return home</Link>
              </div>} />
            </Routes>
          </ShelfProvider>}
      </main>
      <Footer openAbout={() => setAbout(true)} />
      {about && <Modal title="About Folio" onClose={() => setAbout(false)}>
        <div className="about">
          <p>Folio is a place to find your next read and talk about it with other readers.</p>
          <div><BookOpen /><p><strong>Find a book</strong>Search the catalog by title or author, or explore a genre.</p></div>
          <div><BookMarked /><p><strong>Build your shelf</strong>Bookmark books, set a target date and mark finished reads. Guest and member shelves are separate and saved in this browser.</p></div>
          <div><MessagesSquare /><p><strong>Join the conversation</strong>Log in to rate a book from one to five stars. You can write one review per book, update it anytime and comment on other reviews.</p></div>
        </div>
      </Modal>}
    </>
  )
}
