import { useState, useEffect, useCallback } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../state/auth';
import { useToast } from '../../state/toast';
import { Section } from '../ui/Section';
import { useRequestGuard } from '../../lib/use_request_guard';
import { formatDateTime } from '../../lib/format';

interface ReviewsSectionProps {
  courtId: string;
}

interface Review {
  id: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const RATING_LABELS = ['Poor', 'Fair', 'Good', 'Great', 'Excellent'];

export function ReviewsSection({ courtId }: ReviewsSectionProps) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [reload_key, set_reload_key] = useState(0);
  const guard = useRequestGuard();

  const loadReviews = useCallback(async () => {
    const is_current = guard();
    setLoading(true);
    setFailed(false);
    try {
      const response = await api.reviews.list(courtId, { page, pageSize: 5, sort: 'newest' });
      if (!is_current()) return;
      setReviews(response.data || []);
      setTotalPages(response.totalPages || 0);
    } catch {
      if (!is_current()) return;
      setFailed(true);
      setReviews([]);
    } finally {
      if (is_current()) setLoading(false);
    }
  }, [courtId, page, guard]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews, reload_key]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      showToast('error', 'Review Is Empty', 'Write a Few Words About Your Visit.');
      return;
    }

    setSubmitting(true);
    try {
      await api.reviews.create(courtId, { rating, comment: comment.trim() });
      setShowForm(false);
      setComment('');
      setRating(5);
      setPage(1);
      set_reload_key(key => key + 1);
      showToast('success', 'Review Submitted', 'Thank You for Sharing Your Experience.');
    } catch (error: any) {
      showToast('error', 'Review Failed', error?.message || 'Your Review Could Not Be Submitted.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Section
      title="Reviews"
      action={
        isAuthenticated ? (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setShowForm(open => !open)}
            aria-expanded={showForm}
          >
            {showForm ? 'Cancel' : 'Write a Review'}
          </button>
        ) : undefined
      }
    >
      {showForm && (
        <form onSubmit={handleSubmit} className="review-form" noValidate>
          <fieldset className="form-field form-fieldset">
            <legend className="form-label">Your Rating</legend>
            <div className="rating-input" role="radiogroup" aria-label="Your Rating">
              {[1, 2, 3, 4, 5].map(star => (
                <label key={star} className={`rating-star${rating >= star ? ' filled' : ''}`}>
                  <input
                    type="radio"
                    name="rating"
                    value={star}
                    checked={rating === star}
                    onChange={() => setRating(star)}
                    className="visually-hidden"
                  />
                  <span aria-hidden="true">★</span>
                  <span className="visually-hidden">
                    {star} Star{star > 1 ? 's' : ''}: {RATING_LABELS[star - 1]}
                  </span>
                </label>
              ))}
              <span className="rating-value-text">{RATING_LABELS[rating - 1]}</span>
            </div>
          </fieldset>

          <div className="form-field">
            <label htmlFor="review-comment" className="form-label">Your Review</label>
            <textarea
              id="review-comment"
              className="textarea"
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Share Your Experience."
              rows={4}
              disabled={submitting}
            />
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting || !comment.trim()}>
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="reviews-loading" aria-busy="true">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton-card">
              <div className="skeleton skeleton-block" />
            </div>
          ))}
        </div>
      ) : failed ? (
        <div className="empty-state">
          <h3 className="empty-state-title">Could Not Load Reviews</h3>
          <p className="empty-state-message">Check Your Connection and Try Again.</p>
          <button type="button" className="btn btn-primary" onClick={loadReviews}>
            Try Again
          </button>
        </div>
      ) : reviews.length === 0 ? (
        <div className="empty-state">
          <h3 className="empty-state-title">No Reviews Yet</h3>
          <p className="empty-state-message">
            {isAuthenticated
              ? 'Be the First to Review This Court and Help Other Players.'
              : 'Log In to Leave the First Review for This Court.'}
          </p>
        </div>
      ) : (
        <div className="reviews-list">
          {reviews.map(review => (
            <article key={review.id} className="review-card">
              <div className="review-body">
                <div className="review-header">
                  <div className="reviewer-info">
                    <div className="avatar avatar-sm" aria-hidden="true">
                      {review.userAvatar ? (
                        <img src={review.userAvatar} alt="" />
                      ) : (
                        review.userName?.charAt(0).toUpperCase() || 'U'
                      )}
                    </div>
                    <div>
                      <span className="reviewer-name">{review.userName}</span>
                      <span className="review-date">{formatDateTime(review.createdAt)}</span>
                    </div>
                  </div>
                </div>
                {review.comment && <p className="review-comment">{review.comment}</p>}
              </div>
              <div className="review-rating" role="img" aria-label={`${review.rating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map(star => (
                  <span key={star} className={`rating-star${review.rating >= star ? ' filled' : ''}`} aria-hidden="true">★</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && !failed && totalPages > 1 && (
        <nav className="reviews-pagination" aria-label="Review Pagination">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            aria-label="Previous Page"
          >
            Previous
          </button>
          <span className="pagination-info" aria-current="page">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            aria-label="Next Page"
          >
            Next
          </button>
        </nav>
      )}
    </Section>
  );
}
