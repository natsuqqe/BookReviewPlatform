import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, Menu, Search, X } from 'lucide-react'
import { useApp } from '../AppContext'

function Brand() {
  return <Link className="brand" to="/" aria-label="Folio home"><img src="/folio.svg" alt="" width="42" height="36" />Folio</Link>
}

type NavigationProps = { openAbout: () => void }

export function Header({ openAbout }: NavigationProps) {
  const { user, restoring, openAuth, logout } = useApp()
  const [open, setOpen] = useState(false)
  const header = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => { setOpen(false) }, [location])
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => { if (!header.current?.contains(e.target as Node)) setOpen(false) }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); toggle.current?.focus() }
    }
    document.addEventListener('keydown', escape)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('keydown', escape)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])

  function closeMenu() {
    // The mobile dialog trigger disappears when the menu collapses.
    if (open) toggle.current?.focus()
    setOpen(false)
  }

  function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const term = String(new FormData(e.currentTarget).get('search')).trim()
    navigate(term ? '/catalog?' + new URLSearchParams({ search: term }) : '/catalog')
    e.currentTarget.reset()
  }

  return (
    <header className="site-header" ref={header}>
      <div className="wrap header-inner">
        <Brand />
        <button ref={toggle} className="icon-button mobile-toggle" aria-label={open ? 'Close menu' : 'Open menu'}
          aria-controls="navigation" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        <div id="navigation" className={open ? 'navigation open' : 'navigation'}>
          <nav aria-label="Main">
            <NavLink to="/">Home</NavLink>
            <NavLink to="/catalog" className={({ isActive }) => isActive || location.pathname.startsWith('/books/') ? 'active' : ''}>Catalog</NavLink>
            <NavLink to="/shelf">My shelf</NavLink>
            <button onClick={() => { closeMenu(); openAbout() }}>About</button>
          </nav>
          <form className="header-search" role="search" aria-label="Find a book" onSubmit={search}>
            <button type="submit" aria-label="Search"><Search size={18} /></button>
            <input type="search" name="search" aria-label="Search by title or author" placeholder="Search books…" />
          </form>
          <div className="account">
            {restoring ? 'Loading…' : user ? <>
              <div className="identity"><strong title={user.username}>{user.username}</strong><small>{user.role}</small></div>
              <button className="icon-button" title="Log out" aria-label="Log out" onClick={() => { setOpen(false); logout() }}><LogOut size={20} /></button>
            </> : <>
              <button className="log-in" onClick={() => { closeMenu(); openAuth('login') }}>Log in</button>
              <button className="btn" onClick={() => { closeMenu(); openAuth('register') }}>Sign up</button>
            </>}
          </div>
        </div>
      </div>
    </header>
  )
}

export function Footer({ openAbout }: NavigationProps) {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <Brand />
        <nav aria-label="Footer">
          <Link to="/catalog">Catalog</Link>
          <Link to="/shelf">My shelf</Link>
          <button onClick={openAbout}>About &amp; help</button>
        </nav>
        <small>© {new Date().getFullYear()} Folio</small>
      </div>
    </footer>
  )
}
