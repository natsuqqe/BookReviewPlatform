import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Star } from 'lucide-react'
import type { Book, SavedBook } from '../types'
import { BookmarkButton, PlanButton } from './ReadingPlan'

// Artwork only. Every card, rating and link comes from a book returned by the API.
const covers = [
  { title: '1984', author: 'George Orwell', file: '1984.webp', color: '#f6e5dc' },
  { title: 'The Lord of the Rings', author: 'J.R.R. Tolkien', file: 'rings.webp', color: '#e1ece5' },
  { title: "Harry Potter and the Philosopher's Stone", author: 'J.K. Rowling', file: 'philosopher.svg', color: '#e2e8f7' },
  { title: 'Postman API Test Book', author: 'Lab One Test Author', file: 'postman.svg', color: '#f7ecd5' },
  { title: 'Postman API Test Book - Updated', author: 'Lab One Test Author', file: 'postman-updated.svg', color: '#e3edf8' },
]

const normalize = (text: string) => text.trim().toLowerCase().replaceAll('’', "'")

function artwork(book: SavedBook) {
  return covers.find(cover => normalize(cover.title) === normalize(book.title) && normalize(cover.author) === normalize(book.author))
}

// For equally rated books, use the order of the illustrated collection.
export function coverOrder(book: SavedBook) {
  const cover = artwork(book)
  return cover ? covers.indexOf(cover) : covers.length
}

export function Cover({ book }: { book: SavedBook }) {
  const cover = artwork(book)
  const [failed, setFailed] = useState('')
  const palette = ['#245479', '#933d34', '#155450', '#544378']
  return (
    <div className="cover-stage" style={{ backgroundColor: cover?.color }}>
      <div className="cover">
        {cover && cover.file !== failed
          ? <img src={'/covers/' + cover.file} alt={book.title + ' cover'} width="400" height="600"
              onError={() => setFailed(cover.file)} />
          : <div className="type-cover" style={{ backgroundColor: palette[book.id % palette.length] }}>
              <span>{book.title}</span><img src="/covers/orbit.svg" alt="" /><span>{book.author}</span>
            </div>}
      </div>
    </div>
  )
}

export function Rating({ average, count }: { average: number; count: number }) {
  return (
    <span className="rating">
      <Star size={16} fill={count ? 'currentColor' : 'none'} />
      {count ? <><strong>{average.toFixed(1)}</strong> ({count})</> : 'No ratings'}
    </span>
  )
}

export function BookCard({ book, planner }: { book: Book; planner?: boolean }) {
  const { pathname, search } = useLocation()
  return (
    <article className="book-card">
      <Link to={'/books/' + book.id} state={{ catalog: pathname === '/catalog' ? pathname + search : undefined }}>
        <Cover book={book} />
        <h3>{book.title}</h3>
        <p>{book.author}</p>
        <div className="metadata">
          <span>{book.genre && book.genre + ' · '}{book.publicationYear}</span>
          <Rating average={book.averageRating} count={book.reviewCount} />
        </div>
      </Link>
      <BookmarkButton book={book} compact />
      {planner && <PlanButton book={book} />}
    </article>
  )
}
