import { useState, useEffect, useRef } from 'react';
import { useToast } from '../../state/toast';
import type { CourtSurface, CourtType, Amenity, Coordinates, SportType } from '../../types';
import { todayISO } from '../../lib/format';

interface FiltersPanelProps {
  isOpen: boolean;
  onClose: () => void;
  selectedSport: SportType | 'all';
  onSportChange: (sport: SportType | 'all') => void;
  sports: { type: SportType; label: string; icon: React.ReactNode }[];
  surfaces: { value: CourtSurface; label: string }[];
  courtTypes: { value: CourtType; label: string }[];
  amenities: { value: Amenity; label: string }[];
  searchParams: URLSearchParams;
  onFilterChange: (key: string, value: string | string[] | null) => void;
  onFiltersChange: (changes: Record<string, string | string[] | null>) => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  userLocation: Coordinates | null;
  onLocationFound: (coords: Coordinates) => void;
}

export function FiltersPanel({
  isOpen,
  onClose,
  selectedSport,
  onSportChange,
  sports,
  surfaces,
  courtTypes,
  amenities,
  searchParams,
  onFilterChange,
  onFiltersChange,
  hasActiveFilters,
  onClearFilters,
  userLocation,
  onLocationFound,
}: FiltersPanelProps) {
  const { showToast } = useToast();
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [startTime, setStartTime] = useState(searchParams.get('startTime') || '');
  const [endTime, setEndTime] = useState(searchParams.get('endTime') || '');
  const [radius, setRadius] = useState(searchParams.get('radius') || '10');
  const [useMyLocation, setUseMyLocation] = useState(!!userLocation);
  const [locating, setLocating] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    // Escape closes the drawer; Tab stays inside it; focus returns to the opener.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
        )
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, [isOpen]);

  useEffect(() => {
    setUseMyLocation(!!userLocation);
  }, [userLocation]);

  useEffect(() => {
    setPriceRange({
      min: searchParams.get('priceMin') || '',
      max: searchParams.get('priceMax') || '',
    });
    setDate(searchParams.get('date') || '');
    setStartTime(searchParams.get('startTime') || '');
    setEndTime(searchParams.get('endTime') || '');
    setRadius(searchParams.get('radius') || '10');
  }, [searchParams]);

  const handlePriceChange = () => {
    onFiltersChange({ priceMin: priceRange.min || null, priceMax: priceRange.max || null });
  };

  const handleDateChange = () => {
    onFilterChange('date', date || null);
  };

  const handleTimeChange = () => {
    onFiltersChange({ startTime: startTime || null, endTime: endTime || null });
  };

  const handleRadiusChange = () => {
    onFilterChange('radius', radius || null);
  };

  const handleLocationClick = () => {
    if (!navigator.geolocation) {
      showToast('error', 'Location Not Supported', 'Your Browser Does Not Support Geolocation.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        onLocationFound(coords);
        setUseMyLocation(true);
        setLocating(false);
      },
      () => {
        showToast('error', 'Location Unavailable', 'Enable Location Services and Try Again.');
        setUseMyLocation(false);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="filters-overlay" onClick={onClose} aria-hidden="true" />
      <aside className="filters-panel" ref={panelRef} role="dialog" aria-modal="true" aria-label="Filters">
        <div className="filters-header">
          <h2>Filters</h2>
          <div className="filters-header-actions">
            {hasActiveFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={onClearFilters}>
                Clear All
              </button>
            )}
            <button ref={closeRef} type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close Filters">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        <div className="filters-body">
          {/* Sport Filter */}
          <div className="filter-section">
            <h3>Sport</h3>
            <div className="filter-chips">
              <button
                className={`filter-chip ${selectedSport === 'all' ? 'active' : ''}`}
                onClick={() => onSportChange('all')}
                aria-pressed={selectedSport === 'all'}
              >
                All Sports
              </button>
              {sports.map(sport => (
                <button
                  key={sport.type}
                  className={`filter-chip ${selectedSport === sport.type ? 'active' : ''}`}
                  onClick={() => onSportChange(sport.type)}
                  aria-pressed={selectedSport === sport.type}
                >
                  <span aria-hidden="true">{sport.icon}</span>
                  {sport.label}
                </button>
              ))}
            </div>
          </div>

          {/* Court Type */}
          <div className="filter-section">
            <h3>Court Type</h3>
            <div className="filter-options">
              {courtTypes.map(type => (
                <label key={type.value} className="filter-option">
                  <input
                    type="checkbox"
                    checked={searchParams.get('courtType') === type.value}
                    onChange={e => onFilterChange('courtType', e.target.checked ? type.value : null)}
                  />
                  <span>{type.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Surface */}
          <div className="filter-section">
            <h3>Surface</h3>
            <div className="filter-options">
              {surfaces.map(surface => (
                <label key={surface.value} className="filter-option">
                  <input
                    type="checkbox"
                    checked={searchParams.get('surface') === surface.value}
                    onChange={e => onFilterChange('surface', e.target.checked ? surface.value : null)}
                  />
                  <span>{surface.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Amenities */}
          <div className="filter-section">
            <h3>Amenities</h3>
            <div className="filter-options filter-options-multi">
              {amenities.map(amenity => (
                <label key={amenity.value} className="filter-option">
                  <input
                    type="checkbox"
                    checked={searchParams.getAll('amenities').includes(amenity.value)}
                    onChange={e => {
                      const current = searchParams.getAll('amenities');
                      const updated = e.target.checked
                        ? [...current, amenity.value]
                        : current.filter(a => a !== amenity.value);
                      onFilterChange('amenities', updated.length ? updated : null);
                    }}
                  />
                  <span>{amenity.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Price Range */}
          <div className="filter-section">
            <h3>Price per Hour</h3>
            <div className="price-range">
              <div className="price-inputs">
                <div className="form-field">
                  <label className="form-label">Min</label>
                  <input
                    type="number"
                    className="input"
                    value={priceRange.min}
                    onChange={e => setPriceRange(p => ({ ...p, min: e.target.value }))}
                    onBlur={handlePriceChange}
                    placeholder="0"
                    min="0"
                    step="10"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Max</label>
                  <input
                    type="number"
                    className="input"
                    value={priceRange.max}
                    onChange={e => setPriceRange(p => ({ ...p, max: e.target.value }))}
                    onBlur={handlePriceChange}
                    placeholder="500"
                    min="0"
                    step="10"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Date & Time */}
          <div className="filter-section">
            <h3>Date & Time</h3>
            <div className="filter-grid">
              <div className="form-field">
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className="input"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  onBlur={handleDateChange}
                  min={todayISO()}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Start Time</label>
                <input
                  type="time"
                  className="input"
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                  onBlur={handleTimeChange}
                />
              </div>
              <div className="form-field">
                <label className="form-label">End Time</label>
                <input
                  type="time"
                  className="input"
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                  onBlur={handleTimeChange}
                />
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="filter-section">
            <h3>Location</h3>
            <div className="filter-options">
              <label className="filter-option">
                <input
                  type="checkbox"
                  checked={useMyLocation}
                  disabled={locating}
                  onChange={e => {
                    if (e.target.checked) {
                      handleLocationClick();
                    } else {
                      setUseMyLocation(false);
                      onFilterChange('lat', null);
                      onFilterChange('lng', null);
                      onFilterChange('radius', null);
                    }
                  }}
                />
                <span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  {locating ? 'Finding Your Location...' : 'Use My Location'}
                </span>
              </label>
            </div>
            {useMyLocation && (
              <div className="form-field">
                <label htmlFor="filter-radius" className="form-label">Search Radius</label>
                <div className="radius-row">
                  <input
                    id="filter-radius"
                    type="range"
                    min="1"
                    max="50"
                    value={radius}
                    onChange={e => setRadius(e.target.value)}
                    onBlur={handleRadiusChange}
                    className="radius-slider"
                  />
                  <span className="radius-value">{radius} km</span>
                </div>
              </div>
            )}
          </div>

          {/* Verified & Availability */}
          <div className="filter-section">
            <h3>Additional</h3>
            <div className="filter-options">
              <label className="filter-option">
                <input
                  type="checkbox"
                  checked={searchParams.get('isVerified') === 'true'}
                  onChange={e => onFilterChange('isVerified', e.target.checked ? 'true' : null)}
                />
                <span>Verified Courts Only</span>
              </label>
              <label className="filter-option">
                <input
                  type="checkbox"
                  checked={searchParams.get('hasAvailability') === 'true'}
                  onChange={e => onFilterChange('hasAvailability', e.target.checked ? 'true' : null)}
                />
                <span>Available Now</span>
              </label>
            </div>
          </div>
        </div>

        <div className="filters-footer">
          <button className="btn btn-primary btn-block" onClick={onClose}>
            Apply Filters
          </button>
        </div>
      </aside>
    </>
  );
}