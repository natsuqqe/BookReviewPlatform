import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useApp } from '../AppContext'
import { api } from '../api/client'
import { genresOf, useLibrary } from '../api/library'
import { BookCard } from '../components/BookCard'
import { BookEditor } from '../components/BookEditor'
import { Empty, Failure, LoadingBooks } from '../components/Status'

const pageSize = 4

export function Catalog() {
  const { user } = useApp()
  const admin = user?.role === 'Administrator'
  const [adding, setAdding] = useState(false)
  const [params, setParams] = useSearchParams()
  const search = params.get('search') || ''
  const requestedGenre = params.get('genre')?.trim() || ''
  const page = Math.max(1, Math.min(1_000_000, parseInt(params.get('page') || '') || 1))
  const [term, setTerm] = useState(search)
  const library = useLibrary()
  const genres = genresOf(library.data ?? [])
  const genre = genres.find(g => g.toLowerCase() === requestedGenre.toLowerCase()) ?? requestedGenre
  if (genre && !genres.includes(genre)) genres.push(genre)

  const result = useQuery({
    queryKey: ['books', 'catalog', { search, genre: requestedGenre, page }],
    queryFn: ({ signal }) => api.books({ search, genre: requestedGenre, page, pageSize }, signal),
  })
  const total = result.data?.total ?? 0
  const pages = Math.ceil(total / pageSize)

  useEffect(() => { setTerm(search) }, [search])
  useEffect(() => {
    if (result.data && page > Math.max(1, pages)) {
      const current = new URLSearchParams(params)
      current.set('page', String(Math.max(1, pages)))
      setParams(current, { replace: true })
    }
  }, [page, pages, params, result.data, setParams])

  function retryCatalog() {
    if (library.isError) void library.refetch()
    void result.refetch()
  }

  function update(q: string, filter: string, next = 1) {
    const query = new URLSearchParams()
    if (q.trim()) query.set('search', q.trim())
    if (filter) query.set('genre', filter)
    if (next !== 1) query.set('page', String(next))
    setTerm(q.trim())
    setParams(query)
  }

  return (
    <section className="page">
      <title>{`Book catalog · Page ${page} · Folio`}</title>
      <div className="section-head">
        <h1>Book catalog</h1>
        {admin && <button className="btn" onClick={() => setAdding(true)}><Plus size={18} />Add book</button>}
      </div>
      {adding && admin && <BookEditor onClose={() => setAdding(false)} />}
      <form className="filters" role="search" aria-label="Catalog filters" onSubmit={e => {
        e.preventDefault()
        update(term, genre)
      }} onReset={() => update('', '')}>
        <label className="field">Title or author
          <input type="search" value={term} onChange={e => setTerm(e.target.value)}
            placeholder="Search by title or author" maxLength={200} />
        </label>
        <label className="field">Genre
          <select value={genre} onChange={e => update(term, e.target.value)}>
            <option value="">All genres</option>
            {genres.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </label>
        <button className="btn"><Search size={17} />Search</button>
        <button className="text-button" type="reset">Clear filters</button>
      </form>
      {library.isError && !result.isError && <p className="form-error" role="alert">
        Couldn’t load the genre list. <button className="text-button" onClick={() => library.refetch()}>Retry</button>
      </p>}
      <section tabIndex={-1} id="catalog-results" aria-label={`Book results, page ${page}`}>
        {result.isPending ? <LoadingBooks /> : result.error ? <Failure error={result.error} retry={retryCatalog} /> :
          total ? <>
            <p role="status" className="result-count">
              Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total} {total === 1 ? 'book' : 'books'}
            </p>
            <div className="book-grid">{result.data.books.map(book => <BookCard key={book.id} book={book} />)}</div>
            {pages > 1 && <nav aria-label="Catalog pages" className="pagination">
              <button className="icon-button" disabled={page === 1} aria-label="Previous page" onClick={() => update(search, genre, page - 1)}><ChevronLeft /></button>
              <span>Page {page} of {pages}</span>
              <button className="icon-button" disabled={page >= pages} aria-label="Next page" onClick={() => update(search, genre, page + 1)}><ChevronRight /></button>
            </nav>}
          </> : search || genre ? <Empty title="No matching books">
            <p>Try a different title, author or genre.</p>
            <button className="btn secondary" onClick={() => update('', '')}>Clear filters</button>
          </Empty> : <Empty title="No books in the catalog yet" />}
      </section>
    </section>
  )
}
