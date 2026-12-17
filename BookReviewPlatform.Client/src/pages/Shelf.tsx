import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useLibrary } from '../api/library'
import { useShelf } from '../components/ReadingPlan'
import { BookCard } from '../components/BookCard'
import { Empty, Failure, LoadingBooks } from '../components/Status'

export function Shelf() {
  const { plans } = useShelf()
  const library = useLibrary()
  const books = library.data?.filter(book => plans[book.id]).sort((a, b) => {
    const first = plans[a.id]
    const second = plans[b.id]
    return Number(first.finished) - Number(second.finished) || (first.date || 'z').localeCompare(second.date || 'z')
  })

  return (
    <section className="page">
      <title>My shelf · Folio</title>
      <h1>My shelf</h1>
      <p className="intro">Your bookmarked books and reading plans, saved in this browser.</p>
      {library.isPending ? <LoadingBooks /> : library.error ? <Failure error={library.error} retry={library.refetch} /> :
        books?.length ? <div className="book-grid">
          {books.map(book => <BookCard key={book.id} book={book} planner />)}
        </div> : <Empty title="Your shelf is empty">
          <p>Use the bookmark on any book to save it here.</p>
          <Link className="btn" to="/catalog">Explore catalog <ArrowRight size={18} /></Link>
        </Empty>}
    </section>
  )
}
