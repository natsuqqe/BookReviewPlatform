import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useApp } from '../AppContext'
import type { BookDetails } from '../types'
import { Modal } from './Modal'

interface BookDialogProps {
  book: BookDetails
  onClose: () => void
}

export function BookEditor({ book, onClose }: { book?: BookDetails; onClose: () => void }) {
  const cache = useQueryClient()
  const navigate = useNavigate()
  const { notify } = useApp()
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const input = {
        title: String(form.get('title')).trim(),
        author: String(form.get('author')).trim(),
        genre: String(form.get('genre')).trim(),
        publicationYear: Number(form.get('publicationYear')),
        description: String(form.get('description')).trim(),
      }
      if (!input.title || !input.author) throw new Error('Please enter both a title and an author.')
      return book ? api.updateBook(book.id, input) : api.createBook(input)
    },
    onSuccess: async saved => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['books'] }),
        cache.invalidateQueries({ queryKey: ['book', saved.id] }),
      ])
      onClose()
      notify(book ? 'Book updated.' : 'Book added to the catalog.')
      if (!book) navigate(`/books/${saved.id}`)
    },
  })

  return (
    <Modal title={book ? 'Edit book' : 'Add a book'} onClose={() => !save.isPending && onClose()}>
      <form className="form-stack book-editor" onReset={save.reset} onSubmit={event => {
        event.preventDefault()
        if (!save.isPending) save.mutate(new FormData(event.currentTarget))
      }}>
        <label className="field">Title
          <input type="text" name="title" defaultValue={book?.title} maxLength={200} required disabled={save.isPending} />
        </label>
        <label className="field">Author
          <input type="text" name="author" defaultValue={book?.author} maxLength={150} required disabled={save.isPending} />
        </label>
        <div className="book-fields">
          <label className="field">Publication year
            <input type="number" name="publicationYear" defaultValue={book?.publicationYear}
              min={1} max={2100} step={1} required disabled={save.isPending} />
          </label>
          <label className="field">Genre (optional)
            <input type="text" name="genre" defaultValue={book?.genre} maxLength={100} disabled={save.isPending} />
          </label>
        </div>
        <label className="field">Description (optional)
          <textarea name="description" rows={3} defaultValue={book?.description} disabled={save.isPending} />
        </label>
        {save.error && <p className="form-error" role="alert">{save.error.message}</p>}
        <div className="form-actions">
          <button type="reset" className="text-button" disabled={save.isPending}>{book ? 'Reset' : 'Clear'}</button>
          <button type="button" className="btn secondary" disabled={save.isPending} onClick={onClose}>Cancel</button>
          <button type="submit" className="btn" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : book ? 'Save changes' : 'Add book'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function DeleteBookDialog({ book, onClose }: BookDialogProps) {
  const cache = useQueryClient()
  const navigate = useNavigate()
  const { notify } = useApp()
  const remove = useMutation({
    mutationFn: () => api.deleteBook(book.id),
    onSuccess: () => {
      cache.removeQueries({ queryKey: ['book', book.id] })
      cache.removeQueries({ queryKey: ['comments', book.id] })
      void cache.invalidateQueries({ queryKey: ['books'] })
      onClose()
      navigate('/catalog', { replace: true })
      notify('Book deleted.')
    },
  })

  return (
    <Modal title="Delete book?" onClose={() => !remove.isPending && onClose()}>
      <div className="form-stack">
        <p>This will permanently delete <strong>{book.title}</strong> by {book.author} and all its reviews and comments.</p>
        {remove.error && <p className="form-error" role="alert">{remove.error.message}</p>}
        <div className="form-actions">
          <button className="btn secondary" disabled={remove.isPending} onClick={onClose}>Cancel</button>
          <button className="btn danger" disabled={remove.isPending} onClick={() => remove.mutate()}>
            {remove.isPending ? 'Deleting…' : 'Delete book'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
