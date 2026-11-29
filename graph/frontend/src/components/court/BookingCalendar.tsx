import { useState, useEffect, useCallback } from 'react';
import type { Court, TimeSlot } from '../../types';
import { api } from '../../lib/api';
import { formatCurrency, todayISO } from '../../lib/format';

interface BookingCalendarProps {
  court: Court;
  onBook: (slot: TimeSlot) => void;
}

export function BookingCalendar({ court, onBook }: BookingCalendarProps) {
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const loadSlots = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const data = await api.courts.getAvailability(court.id, selectedDate);
      setSlots(data || []);
    } catch {
      setFailed(true);
      setSlots([]);
    } finally {
      setLoading(false);
    }
  }, [court.id, selectedDate]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    api.courts
      .getAvailability(court.id, selectedDate)
      .then(data => {
        if (active) setSlots(data || []);
      })
      .catch(() => {
        if (active) {
          setFailed(true);
          setSlots([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [court.id, selectedDate]);

  const formatDateLabel = (date: string) => {
    const [year, month, day] = date.split('-').map(Number);
    if (!year || !month || !day) return date;
    return new Date(year, month - 1, day).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="booking-calendar">
      <div className="calendar-header">
        <label className="form-field" htmlFor="availability-date">
          <span className="form-label">Date</span>
          <input
            id="availability-date"
            type="date"
            className="input"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
            min={todayISO()}
          />
        </label>
        <span className="calendar-date-label">{formatDateLabel(selectedDate)}</span>
      </div>

      <div className="time-slots" aria-busy={loading}>
        {loading ? (
          <div className="slots-loading">
            <span>Loading Available Slots...</span>
          </div>
        ) : failed ? (
          <div className="no-slots">
            <p>Could Not Load Available Slots.</p>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadSlots}>
              Try Again
            </button>
          </div>
        ) : slots.length === 0 ? (
          <div className="no-slots">
            <p>No Available Time Slots for This Date.</p>
          </div>
        ) : (
          slots.map(slot => (
            <div key={`${slot.startTime}-${slot.status}`} className={`slot-card${slot.status === 'booked' ? ' booked' : ''}`}>
              <div className="slot-time">
                <span>{slot.startTime}</span>
                <span>to</span>
                <span>{slot.endTime}</span>
              </div>
              <div className="slot-price">{formatCurrency(slot.price, court.currency)} / Hour</div>
              <button
                type="button"
                className={`btn ${slot.status === 'booked' ? 'btn-outline' : 'btn-primary'}`}
                onClick={() => slot.status === 'available' && onBook(slot)}
                disabled={slot.status === 'booked'}
              >
                {slot.status === 'booked' ? 'Booked' : 'Book Now'}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
