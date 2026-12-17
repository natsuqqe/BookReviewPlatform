export interface User {
  id: number
  username: string
  email: string
  role: 'Administrator' | 'Member'
}

export interface Session {
  user: User
  token: string
  expiresAt: string
}

export interface BookInput {
  title: string
  author: string
  genre: string
  publicationYear: number
  description: string
}

// Book writes return the saved fields without ratings or reviews.
export interface SavedBook extends BookInput {
  id: number
}

export interface Book extends SavedBook {
  averageRating: number
  reviewCount: number
}

export interface BookDetails extends SavedBook {
  averageRating: number
  reviews: Review[]
}

interface Post {
  id: number
  userId: number
  username: string
  content: string
  createdAt: string
}

export interface Review extends Post {
  rating: number
}

export interface BookComment extends Post {
  reviewId: number
}

interface Page {
  total: number
  page: number
  pageSize: number
}

export interface BookPage extends Page {
  books: Book[]
}

export interface CommentPage extends Page {
  bookId: number
  reviewId: number
  comments: BookComment[]
}
