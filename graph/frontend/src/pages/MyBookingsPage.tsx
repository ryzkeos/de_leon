import { useState, useEffect, useCallback } from 'react';
import { PageLoading } from '../components/ui/PageLoading';
import { useRequestGuard } from '../lib/use_request_guard';
import { Link } from 'react-router-dom';
import { useAuth } from '../state/auth';
import { api } from '../lib/api';
import type { Booking } from '../types';
import { useToast } from '../state/toast';
import { Modal } from '../components/ui/Modal';
import { formatCurrency, formatDate, todayISO, yesterdayISO } from '../lib/format';

type BookingTab = 'upcoming' | 'past' | 'cancelled';

const TABS: { id: BookingTab; label: string }[] = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
  { id: 'cancelled', label: 'Cancelled' },
];

const STATUS_BADGE: Record<string, string> = {
  confirmed: 'badge-success',
  pending: 'badge-warning',
  cancelled: 'badge-error',
  completed: 'badge-neutral',
};

const STATUS_LABEL: Record<string, string> = {
  confirmed: 'Confirmed',
  pending: 'Pending',
  cancelled: 'Cancelled',
  completed: 'Completed',
};

const PAYMENT_LABEL: Record<string, string> = {
  paid: 'Paid',
  pending: 'Payment Pending',
  refunded: 'Refunded',
  failed: 'Payment Failed',
};

export function MyBookingsPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [activeTab, setActiveTab] = useState<BookingTab>('upcoming');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const guard = useRequestGuard();

  const loadBookings = useCallback(async () => {
    const is_current = guard();
    setLoading(true);
    setFailed(false);
    try {
      const today = todayISO();
      const yesterday = yesterdayISO();

      // The tabs are views over the same booking table, not stored categories.
      const params =
        activeTab === 'upcoming'
          ? { status: 'pending,confirmed', fromDate: today, pageSize: 50 }
          : activeTab === 'past'
            ? { status: 'pending,confirmed,completed', beforeDate: yesterday, pageSize: 50 }
            : { status: 'cancelled', pageSize: 50 };

      const response = await api.bookings.list(params);
      if (!is_current()) return;
      setBookings(response.data || []);
    } catch {
      if (!is_current()) return;
      setFailed(true);
      setBookings([]);
    } finally {
      if (is_current()) setLoading(false);
    }
  }, [activeTab, guard]);

  useEffect(() => {
    if (isAuthenticated) loadBookings();
  }, [isAuthenticated, loadBookings]);

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.bookings.cancel(cancelTarget.id);
      showToast('success', 'Booking Cancelled', 'The Court Has Been Released.');
      setCancelTarget(null);
      loadBookings();
    } catch (error: any) {
      showToast('error', 'Cancellation Failed', error?.message || 'The Booking Could Not Be Cancelled.');
    } finally {
      setCancelling(false);
    }
  };

  if (authLoading) return <PageLoading />;

  const emptyTitle =
    activeTab === 'upcoming' ? 'No Upcoming Bookings' : activeTab === 'past' ? 'No Past Bookings' : 'No Cancelled Bookings';

  const emptyMessage =
    activeTab === 'upcoming'
      ? 'You Have Not Booked a Court Yet. Find a Court and Reserve a Time Slot.'
      : activeTab === 'past'
        ? 'You Have No Bookings in the Past.'
        : 'You Have Not Cancelled Any Bookings.';

  return (
    <div className="my-bookings-page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">My Bookings</h1>
            <p className="page-subtitle">Every Court Reservation on Your Account.</p>
          </div>
        </div>

        <div className="tabs" role="tablist" aria-label="Booking status">
          {TABS.map(tab => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`booking-tab-${tab.id}`}
              aria-selected={activeTab === tab.id}
              aria-controls="booking-panel"
              tabIndex={activeTab === tab.id ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              className={`tab ${activeTab === tab.id ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div id="booking-panel" role="tabpanel" aria-labelledby={`booking-tab-${activeTab}`}>
          {loading ? (
            <div className="bookings-loading" aria-busy="true">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="skeleton-card">
                  <div className="skeleton skeleton-block" />
                  <div className="skeleton skeleton-line-wide" />
                </div>
              ))}
            </div>
          ) : failed ? (
            <div className="empty-state">
              <h3 className="empty-state-title">Could Not Load Bookings</h3>
              <p className="empty-state-message">Check Your Connection and Try Again.</p>
              <button type="button" className="btn btn-primary" onClick={loadBookings}>
                Try Again
              </button>
            </div>
          ) : bookings.length === 0 ? (
            <div className="empty-state">
              <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <h3 className="empty-state-title">{emptyTitle}</h3>
              <p className="empty-state-message">{emptyMessage}</p>
              <Link to="/explore" className="btn btn-primary">
                Find Courts
              </Link>
            </div>
          ) : (
            <div className="bookings-list">
              {bookings.map(booking => (
                <article key={booking.id} className="booking-card">
                  <div className="booking-card-header">
                    <div className="booking-court-info">
                      <div className="booking-court-image">
                        {booking.courtImage ? (
                          <img src={booking.courtImage} alt="" loading="lazy" />
                        ) : (
                          <div className="court-card-placeholder" aria-hidden="true">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                              <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="2" />
                              <path d="M12 3v18M3 12h18" strokeWidth="1.5" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="booking-court-details">
                        <h3>
                          <Link to={`/court/${booking.courtId}`} className="court-card-title-link">
                            {booking.courtName || 'Court'}
                          </Link>
                        </h3>
                        {booking.courtLocation && (
                          <p className="booking-court-location">{booking.courtLocation}</p>
                        )}
                      </div>
                    </div>
                    <div className="booking-date-time">
                      <div className="booking-date">{formatDate(booking.date, { weekday: 'short', month: 'short', day: 'numeric' })}</div>
                      <div className="booking-time">{booking.startTime} - {booking.endTime}</div>
                    </div>
                  </div>

                  <div className="booking-card-body">
                    <div className="booking-status">
                      <span className={`badge ${STATUS_BADGE[booking.status] || 'badge-neutral'}`}>
                        {STATUS_LABEL[booking.status] || booking.status}
                      </span>
                      <span className="booking-payment">
                        {PAYMENT_LABEL[booking.paymentStatus] || booking.paymentStatus}
                      </span>
                    </div>
                    <div className="booking-price">
                      <span className="booking-total">
                        {formatCurrency(booking.totalPrice, booking.currency)}
                      </span>
                    </div>
                  </div>

                  <div className="booking-card-footer">
                    <Link to={`/court/${booking.courtId}`} className="btn btn-outline btn-sm">
                      View Court
                    </Link>
                    {(booking.status === 'confirmed' || booking.status === 'pending') && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setCancelTarget(booking)}
                      >
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={!!cancelTarget}
        title="Cancel Booking"
        busy={cancelling}
        onClose={() => {
          if (cancelling) return;
          setCancelTarget(null);
        }}
        footer={
          <>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setCancelTarget(null)}
              disabled={cancelling}
            >
              Keep Booking
            </button>
            <button type="button" className="btn btn-danger" onClick={confirmCancel} disabled={cancelling}>
              {cancelling ? 'Cancelling...' : 'Cancel Booking'}
            </button>
          </>
        }
      >
        <p>
          Are You Sure You Want to Cancel This Booking? The Court Slot Will Be Released
          Immediately and This Action Cannot Be Undone.
        </p>
        {cancelTarget && (
          <div className="booking-summary">
            <h3>{cancelTarget.courtName}</h3>
            <p className="booking-detail">
              <strong>Date</strong>
              <span>{formatDate(cancelTarget.date)}</span>
            </p>
            <p className="booking-detail">
              <strong>Time</strong>
              <span>{cancelTarget.startTime} - {cancelTarget.endTime}</span>
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
