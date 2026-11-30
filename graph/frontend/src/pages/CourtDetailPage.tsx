import { useState, useEffect, useRef } from 'react';
import { PageLoading } from '../components/ui/PageLoading';
import { useRequestGuard } from '../lib/use_request_guard';
import { Link, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import type { Court, TimeSlot } from '../types';
import { CourtGallery } from '../components/court/CourtGallery';
import { CourtInfo } from '../components/court/CourtInfo';
import { CourtAmenities } from '../components/court/CourtAmenities';
import { BookingCalendar } from '../components/court/BookingCalendar';
import { ReviewsSection } from '../components/court/ReviewsSection';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../state/auth';
import { useToast } from '../state/toast';
import { courtTypeLabel, formatCurrency, formatDate, formatDuration, sportLabel } from '../lib/format';

type TabId = 'info' | 'availability' | 'reviews';

export function CourtDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [court, setCourt] = useState<Court | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [booking, setBooking] = useState(false);
  const [confirmedTotal, setConfirmedTotal] = useState<{ amount: number; currency: string } | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  const tabParam = searchParams.get('tab');
  const activeTab: TabId = tabParam === 'availability' || tabParam === 'reviews' ? tabParam : 'info';

  useEffect(() => {
    if (id) loadCourt();
  }, [id]);

  const guard = useRequestGuard();

  const loadCourt = async () => {
    const is_current = guard();
    setLoading(true);
    setLoadError(null);
    try {
      const data = await api.courts.get(id!);
      if (!is_current()) return;
      setCourt(data);
    } catch (error: any) {
      if (is_current()) setLoadError(error?.message || 'Court Not Found.');
    } finally {
      if (is_current()) setLoading(false);
    }
  };

  const setTab = (tab: TabId) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'info') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const handleBook = (slot: TimeSlot) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/court/${id}` } });
      return;
    }
    setConfirmedTotal(null);
    setSelectedSlot(slot);
    setBookingModalOpen(true);
  };

  const confirmBooking = async () => {
    if (!selectedSlot || !court) return;
    setBooking(true);
    try {
      const created = await api.bookings.create({
        courtId: court.id,
        date: selectedSlot.date,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
      });
      const amount = created?.totalPrice ?? selectedSlot.price;
      const currency = created?.currency ?? court.currency;
      setConfirmedTotal({ amount, currency });
      showToast(
        'success',
        'Booking Confirmed',
        `Your Court Is Reserved for ${selectedSlot.startTime} - ${selectedSlot.endTime}.`
      );
      setBookingModalOpen(false);
      setSelectedSlot(null);
    } catch (error: any) {
      showToast('error', 'Booking Failed', error?.message || 'The Slot Could Not Be Booked.');
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return <PageLoading className="court-detail-loading" />;
  }

  if (loadError || !court) {
    return (
      <div className="court-detail-not-found" ref={errorRef}>
        <h1 className="not-found-code">404</h1>
        <h2 className="page-title">Court Not Found</h2>
        <p>{loadError || 'This Court Is No Longer Available.'}</p>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/explore')}>
          Explore Courts
        </button>
      </div>
    );
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: 'info', label: 'Information' },
    { id: 'availability', label: 'Availability' },
    { id: 'reviews', label: `Reviews (${court.reviewCount || 0})` },
  ];

  return (
    <div className="court-detail-page">
      <div className="container">
        <CourtGallery images={court.images} courtName={court.name} />

        <div className="court-detail-header">
          <div className="court-detail-meta">
            <span className="badge badge-primary">{sportLabel(court.sportType)}</span>
            <span className="badge badge-neutral">{courtTypeLabel(court.courtType)}</span>
            {court.isVerified && <span className="badge badge-success">Verified</span>}
          </div>
          <h1 className="court-detail-title">{court.name}</h1>
          <p className="court-detail-location">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>
              {court.address?.street}, {court.address?.city}, {court.address?.state || court.address?.country}{' '}
              {court.address?.postalCode}
            </span>
          </p>
          {(court.coordinates?.lat || court.coordinates?.lng) ? (
            <Link to={`/finder?court=${court.id}`} className="btn btn-outline btn-sm court-detail-directions">
              Get Directions
            </Link>
          ) : null}
          <div className="court-detail-rating">
            {court.averageRating ? (
              <>
                <span className="rating-value">{court.averageRating.toFixed(1)}</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 9 8.26 12 2" />
                </svg>
                <span className="rating-count">({court.reviewCount || 0} Reviews)</span>
              </>
            ) : (
              <span className="no-rating">No Reviews Yet</span>
            )}
          </div>
        </div>

        <div className="court-detail-tabs" role="tablist" aria-label="Court Details">
          {tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              onClick={() => setTab(tab.id)}
              className={`tab ${activeTab === tab.id ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          className="court-detail-content"
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
          tabIndex={0}
        >
          {activeTab === 'info' && (
            <>
              <CourtInfo court={court} />
              <CourtAmenities amenities={court.amenities} />
            </>
          )}
          {activeTab === 'availability' && <BookingCalendar court={court} onBook={handleBook} />}
          {activeTab === 'reviews' && <ReviewsSection courtId={court.id} />}
        </div>
      </div>

      <Modal
        open={bookingModalOpen && !!selectedSlot}
        title="Confirm Booking"
        busy={booking}
        onClose={() => {
          if (booking) return;
          setBookingModalOpen(false);
          setSelectedSlot(null);
        }}
        footer={
          <>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setBookingModalOpen(false);
                setSelectedSlot(null);
              }}
              disabled={booking}
            >
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={confirmBooking} disabled={booking}>
              {booking ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </>
        }
      >
        {selectedSlot && (
          <div className="booking-summary">
            <h3>{court.name}</h3>
            <p className="booking-detail">
              <strong>Date</strong>
              <span>{formatDate(selectedSlot.date)}</span>
            </p>
            <p className="booking-detail">
              <strong>Time</strong>
              <span>{selectedSlot.startTime} - {selectedSlot.endTime}</span>
            </p>
            <p className="booking-detail">
              <strong>Duration</strong>
              <span>{formatDuration(selectedSlot.startTime, selectedSlot.endTime)}</span>
            </p>
            <p className="booking-detail price">
              <strong>Total</strong>
              <span>{formatCurrency(confirmedTotal?.amount ?? selectedSlot.price, confirmedTotal?.currency ?? court.currency)}</span>
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
