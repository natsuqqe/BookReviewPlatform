import { useQuery } from '@tanstack/react-query'
import type { Book } from '../types'
import { api } from './client'

// The API has no genres or saved-books endpoint. Share one index across
// discovery, genre options and My shelf. The catalog itself uses server paging.
async function library(signal: AbortSignal) {
  const result: Book[] = []
  for (let page = 1; ; page++) {
    const { books, total } = await api.books({ page, pageSize: 100 }, signal)
    result.push(...books)
    if (!books.length || result.length >= total) break
  }
  return result
}

export function useLibrary() {
  return useQuery({
    queryKey: ['books', 'library'],
    queryFn: ({ signal }) => library(signal),
  })
}

export function genresOf(books: Book[]) {
  const labels = new Map<string, string>()
  for (const book of books) {
    const label = book.genre.trim()
    const key = label.toLowerCase()
    if (!key || labels.has(key)) continue
    labels.set(key, label[0].toUpperCase() + label.slice(1))
  }
  return [...labels.values()].sort((a, b) => a.localeCompare(b))
}
