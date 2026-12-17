import type {
  BookComment, BookDetails, BookInput, BookPage, CommentPage, Review, SavedBook, Session, User,
} from '../types'

const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')
let accessToken: string | null = null
let handleUnauthorized: (() => void) | undefined

export function setAuth(token: string | null, onUnauthorized?: () => void) {
  accessToken = token
  handleUnauthorized = onUnauthorized
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const statusMessages: Record<number, string> = {
  400: 'Please check the information you entered.',
  401: 'Please sign in again to continue.',
  403: 'You do not have permission to do that.',
  404: 'We could not find this item. It may have been removed.',
  409: 'This entry already exists.',
}

function errorMessage(response: Response, text: string): string {
  // Never display server logs or the development exception page.
  if (response.status >= 500) return 'The book service is unavailable. Please try again later.'

  const contentType = response.headers.get('content-type') ?? ''
  if (text && contentType.includes('text/plain')) return text
  if (text && contentType.includes('json')) {
    try {
      const problem = JSON.parse(text)
      if (typeof problem === 'string') return problem
      const validation = Object.values(problem.errors ?? {}).flat().join(' ')
      if (validation) return validation
      if (problem.message) return problem.message
    } catch {
      // Fall back to the HTTP status when the server sends malformed JSON.
    }
  }
  return statusMessages[response.status] ?? 'Something went wrong. Please try again.'
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: object
  auth?: boolean
  signal?: AbortSignal
}

async function request<T = void>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth, signal } = options
  const token = auth ? accessToken : null
  const headers = new Headers()
  if (body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  let text: string
  try {
    response = await fetch(baseUrl + path, { method, headers, body: JSON.stringify(body), signal })
    text = await response.text()
  } catch {
    if (signal?.aborted) throw new ApiError(0, 'Request cancelled.')
    throw new ApiError(0, 'Could not reach the book service. Check your connection and try again.')
  }

  if (!response.ok) {
    // A delayed response from an earlier session must not sign out a new user.
    if (response.status === 401 && token && token === accessToken) handleUnauthorized?.()
    throw new ApiError(response.status, errorMessage(response, text))
  }
  if (response.status === 204) return undefined as T
  try {
    return JSON.parse(text)
  } catch {
    throw new ApiError(response.status, 'The book service returned an unexpected response.')
  }
}

interface BookFilters {
  search?: string
  genre?: string
  page?: number
  pageSize?: number
}

type Credentials = { email: string; password: string }
type ReviewInput = Pick<Review, 'rating' | 'content'>
type CreatedReview = { id: number; bookId: number; rating: number }
type CreatedComment = Pick<BookComment, 'id' | 'reviewId' | 'userId' | 'content'>

export const api = {
  register: (body: Credentials & { username: string }) =>
    request<User>('/auth/register', { method: 'POST', body }),
  login: (body: Credentials) => request<Session>('/auth/login', { method: 'POST', body }),
  me: (signal?: AbortSignal) => request<User>('/users/me', { auth: true, signal }),

  books(filters: BookFilters = {}, signal?: AbortSignal) {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(filters)) {
      if (value != null && value !== '') query.set(key, String(value))
    }
    return request<BookPage>(`/books?${query}`, { signal })
  },
  book: (id: number, signal?: AbortSignal) => request<BookDetails>(`/books/${id}`, { signal }),
  createBook: (body: BookInput) => request<SavedBook>('/books', { method: 'POST', auth: true, body }),
  updateBook: (id: number, body: BookInput) =>
    request<SavedBook>(`/books/${id}`, { method: 'PUT', auth: true, body }),
  deleteBook: (id: number) => request(`/books/${id}`, { method: 'DELETE', auth: true }),

  createReview: (body: ReviewInput & { bookId: number }) =>
    request<CreatedReview>('/reviews', { method: 'POST', auth: true, body }),
  updateReview: (id: number, body: ReviewInput) =>
    request(`/reviews/${id}`, { method: 'PUT', auth: true, body }),
  deleteReview: (id: number) => request(`/reviews/${id}`, { method: 'DELETE', auth: true }),

  comments: (bookId: number, reviewId: number, page = 1, signal?: AbortSignal) =>
    request<CommentPage>(`/books/${bookId}/reviews/${reviewId}/comments?page=${page}`, { signal }),
  createComment: (body: { reviewId: number; content: string }) =>
    request<CreatedComment>('/comments', { method: 'POST', auth: true, body }),
  updateComment: (id: number, body: { content: string }) =>
    request(`/comments/${id}`, { method: 'PUT', auth: true, body }),
  deleteComment: (id: number) => request(`/comments/${id}`, { method: 'DELETE', auth: true }),
}
