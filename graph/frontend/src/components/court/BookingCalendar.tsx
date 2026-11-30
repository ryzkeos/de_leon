import { useState, useEffect } from 'react';
import { FiCalendar, FiAlertCircle } from 'react-icons/fi';
import type { Court, TimeSlot } from '../../types';
import { api } from '../../lib/api';
import { formatCurrency, todayISO } from '../../lib/format';

interface BookingCalendarProps {
  court: Court;
  onBook: (slot: TimeSlot) => void;
}

function shiftDate(date: string, days: number) {
  const [year, month, day] = date.split('-').map(Number);
  const next = new Date(year, month - 1, day + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
}

export function BookingCalendar({ court, onBook }: BookingCalendarProps) {
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const [reload_key, set_reload_key] = useState(0);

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
  }, [court.id, selectedDate, reload_key]);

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
            onChange={e => {
              const next = e.target.value;
              if (next && next >= todayISO()) setSelectedDate(next);
            }}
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
          <div className="empty-state slots-empty" role="alert">
            <FiAlertCircle className="empty-state-icon" aria-hidden="true" />
            <h4 className="empty-state-title">Could Not Load Slots</h4>
            <p className="empty-state-message">Check Your Connection and Try Again.</p>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => set_reload_key(key => key + 1)}>
              Try Again
            </button>
          </div>
        ) : slots.length === 0 ? (
          <div className="empty-state slots-empty">
            <FiCalendar className="empty-state-icon" aria-hidden="true" />
            <h4 className="empty-state-title">No Slots on This Date</h4>
            <p className="empty-state-message">This Court Has No Open Hours for {formatDateLabel(selectedDate)}. Pick Another Day to See Availability.</p>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}>
              Check Next Day
            </button>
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
