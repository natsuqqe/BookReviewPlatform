import { useState } from 'react'
import { ArrowLeft, PenLine, Trash2 } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useApp } from '../AppContext'
import { api, ApiError } from '../api/client'
import { Cover, Rating } from '../components/BookCard'
import { BookEditor, DeleteBookDialog } from '../components/BookEditor'
import { Discussion } from '../components/Discussion'
import { BookmarkButton, PlanButton } from '../components/ReadingPlan'
import { Empty, Failure } from '../components/Status'

export function Details() {
  const { user } = useApp()
  const { state } = useLocation()
  const { id } = useParams()
  const bookId = Number(id)
  const valid = Number.isInteger(bookId) && bookId > 0 && bookId <= 2147483647
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)
  const result = useQuery({
    queryKey: ['book', bookId],
    queryFn: ({ signal }) => api.book(bookId, signal),
    enabled: valid,
  })
  const book = result.data
  const missing = !valid || (result.error instanceof ApiError && result.error.status === 404)
  const title = missing ? 'Book not found' : book?.title || 'Book details'

  return (
    <div className="page details">
      <title>{`${title} · Folio`}</title>
      <Link className="text-button back" to={state?.catalog || '/catalog'}><ArrowLeft size={17} />Back to catalog</Link>
      {!valid ? <Empty title="Book not found" /> :
        result.isPending ? <div className="status" role="status">Loading book…</div> :
        result.error ? <Failure error={result.error} retry={result.refetch} /> :
        book && <>
          <article className="detail-grid">
            <Cover book={book} />
            <div className="book-info">
              <div className="book-facts">{book.genre && <span>{book.genre}</span>}{book.publicationYear}</div>
              <h1>{book.title}</h1>
              <p className="author">by {book.author}</p>
              <div className="detail-rating">
                <Rating average={book.averageRating} count={book.reviews.length} />
                <a className="text-button" href="#reviews">{book.reviews.length ? 'Read reviews' : 'Go to reviews'}</a>
              </div>
              <p className="description">{book.description || 'No description available.'}</p>
              <div className="detail-actions">
                <BookmarkButton book={book} />
                <PlanButton book={book} />
              </div>
              {user?.role === 'Administrator' && <div className="admin-actions">
                <button className="text-button" onClick={() => setDialog('edit')}><PenLine size={16} />Edit book</button>
                <button className="text-button" onClick={() => setDialog('delete')}><Trash2 size={16} />Delete book</button>
                {dialog === 'edit' && <BookEditor book={book} onClose={() => setDialog(null)} />}
                {dialog === 'delete' && <DeleteBookDialog book={book} onClose={() => setDialog(null)} />}
              </div>}
            </div>
          </article>
          <Discussion key={book.id} bookId={book.id} reviews={book.reviews} />
        </>}
    </div>
  )
}
