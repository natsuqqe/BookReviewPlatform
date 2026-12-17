import { useState } from 'react'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, MessageCircle, PenLine, Star, Trash2 } from 'lucide-react'
import { api } from '../api/client'
import { useApp } from '../AppContext'
import type { BookComment, Review } from '../types'
import { Modal } from './Modal'
import '../styles/discussion.css'

type DialogTarget = (
  | { kind: 'review'; post?: Review }
  | { kind: 'comment'; reviewId: number; post?: BookComment }
) & { remove?: boolean }

type OpenDialog = (target: DialogTarget) => void
const stars = [1, 2, 3, 4, 5]

export function Discussion({ bookId, reviews }: { bookId: number; reviews: Review[] }) {
  const { user, openAuth } = useApp()
  const [dialog, setDialog] = useState<DialogTarget>()
  const reviewed = reviews.some(review => review.userId === user?.id)
  const newestFirst = [...reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)

  function open(target: DialogTarget) {
    if (user) setDialog(target)
    else openAuth('login')
  }

  return (
    <section className="discussion" id="reviews" aria-labelledby="reviews-title">
      <div className="discussion-heading">
        <h2 id="reviews-title">Reader reviews <span>({reviews.length})</span></h2>
        {!reviewed && (
          <button className="btn" onClick={() => open({ kind: 'review' })}>
            <PenLine size={17} /> {user ? 'Write a review' : 'Log in to review'}
          </button>
        )}
      </div>
      {!reviews.length && (
        <div className="discussion-empty">
          <MessageCircle size={28} />
          <p>Be the first to share what you thought of this book.</p>
        </div>
      )}
      {newestFirst.map(review => (
        <article className="review" key={review.id}>
          <Post post={review} open={open} />
          <Thread bookId={bookId} reviewId={review.id} open={open} initiallyOpen={reviews.length === 1} />
        </article>
      ))}
      {dialog && user && (
        <PostDialog target={dialog} bookId={bookId} close={() => setDialog(undefined)} />
      )}
    </section>
  )
}

function Post({ post, open }: { post: Review | BookComment; open: OpenDialog }) {
  const { user } = useApp()
  const mine = post.userId === user?.id
  const target: DialogTarget = 'rating' in post
    ? { kind: 'review', post }
    : { kind: 'comment', reviewId: post.reviewId, post }
  // CreatedAt is written as UTC, but a MySQL DATETIME may come back without a zone.
  const timestamp = /(?:Z|[+-]\d\d:\d\d)$/i.test(post.createdAt) ? post.createdAt : post.createdAt + 'Z'

  return (
    <div className="discussion-post">
      <div className="post-byline">
        <span className="post-initial" aria-hidden="true">{Array.from(post.username)[0]}</span>
        <div>
          <strong>{post.username}{mine && ' (you)'}</strong>
          <time dateTime={timestamp}>
            {new Date(timestamp).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
          </time>
        </div>
        <div className="post-tools">
          {mine && (
            <button className="icon-button" aria-label={`Edit ${target.kind}`} onClick={() => open(target)}>
              <PenLine size={16} />
            </button>
          )}
          {(mine || user?.role === 'Administrator') && (
            <button className="icon-button" aria-label={`Delete ${target.kind}`} onClick={() => open({ ...target, remove: true })}>
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>
      {'rating' in post && (
        <div className="post-stars" role="img" aria-label={`${post.rating} out of 5 stars`}>
          {stars.map(n => <Star key={n} size={16} fill={n <= post.rating ? 'currentColor' : 'none'} />)}
        </div>
      )}
      <p>{post.content}</p>
    </div>
  )
}

interface ThreadProps {
  bookId: number
  reviewId: number
  initiallyOpen: boolean
  open: OpenDialog
}

function Thread({ bookId, reviewId, initiallyOpen, open }: ThreadProps) {
  const { user } = useApp()
  const [expanded, setExpanded] = useState(initiallyOpen)
  const query = useInfiniteQuery({
    queryKey: ['comments', bookId, reviewId],
    enabled: expanded,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => api.comments(bookId, reviewId, pageParam, signal),
    getNextPageParam: ({ page, pageSize, total }) => page * pageSize < total ? page + 1 : undefined,
  })
  const total = query.data?.pages[0].total

  return (
    <>
      <button className="text-button thread-toggle" aria-expanded={expanded}
        aria-controls={`comments-${reviewId}`} onClick={() => setExpanded(!expanded)}>
        <MessageCircle size={16} /> Comments {total !== undefined && `(${total})`} <ChevronDown size={16} />
      </button>
      <div id={`comments-${reviewId}`} className="review-thread" hidden={!expanded}>
        {query.isPending && <p role="status">Loading comments…</p>}
        {total === 0 && <p>No comments yet.</p>}
        {query.data?.pages.map(page => page.comments.map(comment => (
          <Post key={comment.id} post={comment} open={open} />
        )))}
        {query.isError && (
          <p className="form-error" role="alert">
            {query.error.message}{' '}
            <button className="text-button" onClick={() => query.isFetchNextPageError ? query.fetchNextPage() : query.refetch()}>
              Try again
            </button>
          </p>
        )}
        {query.hasNextPage && !query.isError && (
          <button className="text-button" disabled={query.isFetching} onClick={() => query.fetchNextPage()}>
            {query.isFetchingNextPage ? 'Loading…' : 'More comments'}
          </button>
        )}
        {query.data && (
          <button className="text-button" onClick={() => open({ kind: 'comment', reviewId })}>
            <PenLine size={16} /> {user ? 'Add a comment' : 'Log in to comment'}
          </button>
        )}
      </div>
    </>
  )
}

interface DialogProps {
  bookId: number
  target: DialogTarget
  close: () => void
}

function PostDialog({ bookId, target, close }: DialogProps) {
  const { notify } = useApp()
  const cache = useQueryClient()
  const { kind, post, remove } = target
  const [content, setContent] = useState(post?.content ?? '')
  const [rating, setRating] = useState(kind === 'review' ? post?.rating ?? 0 : 0)
  const title = remove ? `Delete ${kind}?` : post ? `Edit ${kind}` : kind === 'review' ? 'Write a review' : 'Add a comment'

  const save = useMutation({
    mutationFn: async () => {
      if (remove && post) {
        if (kind === 'review') await api.deleteReview(post.id)
        else await api.deleteComment(post.id)
        return
      }
      const body = { content: content.trim() }
      if (!body.content) throw new Error(`Please enter a ${kind} before submitting.`)
      if (kind === 'review') {
        if (post) await api.updateReview(post.id, { ...body, rating })
        else await api.createReview({ ...body, rating, bookId })
      } else {
        if (post) await api.updateComment(post.id, body)
        else await api.createComment({ ...body, reviewId: target.reviewId })
      }
    },
    onSuccess: async () => {
      if (target.kind === 'comment') {
        await cache.invalidateQueries({ queryKey: ['comments', bookId, target.reviewId] })
      } else {
        await Promise.all([
          cache.invalidateQueries({ queryKey: ['book', bookId] }),
          cache.invalidateQueries({ queryKey: ['books'] }),
        ])
      }
      notify(`${kind === 'review' ? 'Review' : 'Comment'} ${remove ? 'deleted' : post ? 'updated' : 'posted'}.`)
      close()
    },
  })

  return (
    <Modal title={title} onClose={() => { if (!save.isPending) close() }}>
      <form className="form-stack" onSubmit={event => {
        event.preventDefault()
        if (!save.isPending) save.mutate()
      }}>
        {remove ? (
          <p>This will permanently delete {kind === 'review' ? 'the review and all its comments' : 'the comment'}.</p>
        ) : (
          <>
            {kind === 'review' && (
              <fieldset className="review-rating" disabled={save.isPending}>
                <legend>Your rating</legend>
                <div>
                  {stars.map(n => (
                    <label key={n}>
                      <input type="radio" name="rating" value={n} checked={n === rating} required
                        aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} onChange={() => setRating(n)} />
                      <Star size={30} fill={n <= rating ? 'currentColor' : 'none'} />
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <label className="field">
              Your {kind}
              <textarea value={content} maxLength={2000} required disabled={save.isPending}
                rows={kind === 'review' ? 6 : 4} onChange={event => setContent(event.target.value)} />
              <small className="post-counter">{content.length} / 2000</small>
            </label>
          </>
        )}
        {save.error && <p role="alert" className="form-error">{save.error.message}</p>}
        <div className="form-actions">
          <button type="button" className="btn secondary" onClick={close} disabled={save.isPending}>Cancel</button>
          <button type="submit" className={remove ? 'btn danger' : 'btn'} disabled={save.isPending}>
            {save.isPending ? 'Working…' : remove ? `Delete ${kind}` : post ? 'Save changes' : `Post ${kind}`}
          </button>
        </div>
      </form>
    </Modal>
  )
}
