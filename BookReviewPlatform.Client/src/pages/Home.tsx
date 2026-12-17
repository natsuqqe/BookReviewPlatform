import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Shuffle } from 'lucide-react'
import { genresOf, useLibrary } from '../api/library'
import { coverOrder, BookCard } from '../components/BookCard'
import { Empty, Failure, LoadingBooks } from '../components/Status'
import type { Book } from '../types'

function Featured({ books }: { books: Book[] }) {
  const track = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: true, end: true })
  useEffect(() => {
    const row = track.current!
    function update() {
      setEdges({ start: row.scrollLeft < 2, end: row.scrollLeft + row.clientWidth >= row.scrollWidth - 2 })
    }
    const observer = new ResizeObserver(update)
    observer.observe(row)
    row.addEventListener('scroll', update)
    return () => { observer.disconnect(); row.removeEventListener('scroll', update) }
  }, [books.length])

  function slide(direction: number) {
    const row = track.current!
    const cards = row.querySelectorAll('article')
    if (cards.length > 1) row.scrollBy({ left: direction * (cards[1].offsetLeft - cards[0].offsetLeft) })
  }

  const featured = [...books].sort((a, b) =>
    b.averageRating - a.averageRating || coverOrder(a) - coverOrder(b))
  return <>
    <div className="section-head">
      <h2>Featured books</h2>
      <Link to="/catalog" className="text-button">View all <ArrowRight size={17} /></Link>
      {!(edges.start && edges.end) && <div className="arrows">
        <button className="icon-button" disabled={edges.start} aria-label="Previous books" onClick={() => slide(-1)}><ChevronLeft /></button>
        <button className="icon-button" disabled={edges.end} aria-label="Next books" onClick={() => slide(1)}><ChevronRight /></button>
      </div>}
    </div>
    <div ref={track} className="book-grid carousel">
      {featured.map(book => <BookCard key={book.id} book={book} />)}
    </div>
  </>
}

export function Home() {
  const library = useLibrary()
  const books = library.data || []
  const genres = genresOf(books)
  const navigate = useNavigate()

  function surprise() {
    const random = books[Math.floor(Math.random() * books.length)]
    if (random) navigate('/books/' + random.id)
  }

  return <>
    <title>Folio · Book Review Platform</title>
    <section className="hero">
      <img className="hero-art" alt="" src="/coast.webp" srcSet="/coast-small.webp 920w, /coast.webp 1838w"
        sizes="(max-width: 700px) 100vw, (max-width: 1400px) 65vw, 910px" fetchPriority="high" />
      <div className="hero-copy">
        <h1>Find your next<br /><em>favorite book.</em></h1>
        <p>Discover books, share reviews, and keep track of what you want to read next.</p>
        <div className="hero-actions">
          <Link className="btn" to="/catalog">Explore catalog <ArrowRight size={19} /></Link>
          <button className="btn secondary" onClick={surprise} disabled={!books.length}><Shuffle size={18} />Surprise me</button>
        </div>
      </div>
    </section>
    <section className="featured" aria-label="Featured books">
      {library.isPending ? <LoadingBooks /> : library.error ? <Failure error={library.error} retry={library.refetch} /> :
        books.length ? <Featured books={books} /> :
        <Empty title="No books yet"><p>New books will appear here as they’re added to the catalog.</p></Empty>}
    </section>
    {!!genres.length && <section className="discovery">
      <div className="section-head"><h2>Browse by genre</h2></div>
      <div className="genres">
        {genres.map(genre => <Link key={genre} to={'/catalog?' + new URLSearchParams({ genre })}>
          {genre}<ArrowUpRight size={21} />
        </Link>)}
      </div>
    </section>}
  </>
}
