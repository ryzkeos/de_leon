import { useState, useEffect, useCallback, useRef } from 'react';
import { BalancedGrid } from '../components/ui/BalancedGrid';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import type { Court, CourtSurface, CourtType, Amenity, SportType, Coordinates } from '../types';
import { CourtCard } from '../components/court/CourtCard';
import { SportFilter } from '../components/sport/SportFilter';
import { FiltersPanel } from '../components/ui/FiltersPanel';
import {
  FiActivity, FiTarget, FiUsers,
} from 'react-icons/fi';

const SPORTS: { type: SportType; label: string; icon: React.ReactNode }[] = [
  { type: 'tennis', label: 'Tennis', icon: <FiActivity size={24} /> },
  { type: 'basketball', label: 'Basketball', icon: <FiActivity size={24} /> },
  { type: 'football', label: 'Football', icon: <FiActivity size={24} /> },
  { type: 'volleyball', label: 'Volleyball', icon: <FiActivity size={24} /> },
  { type: 'padel', label: 'Padel', icon: <FiActivity size={24} /> },
  { type: 'badminton', label: 'Badminton', icon: <FiActivity size={24} /> },
  { type: 'pickleball', label: 'Pickleball', icon: <FiTarget size={24} /> },
  { type: 'futsal', label: 'Futsal', icon: <FiActivity size={24} /> },
  { type: 'squash', label: 'Squash', icon: <FiActivity size={24} /> },
  { type: 'table_tennis', label: 'Table Tennis', icon: <FiActivity size={24} /> },
  { type: 'handball', label: 'Handball', icon: <FiUsers size={24} /> },
];

const SURFACES: { value: CourtSurface; label: string }[] = [
  { value: 'hard', label: 'Hard Court' },
  { value: 'clay', label: 'Clay' },
  { value: 'grass', label: 'Grass' },
  { value: 'artificial_grass', label: 'Artificial Grass' },
  { value: 'wood', label: 'Wood' },
  { value: 'synthetic', label: 'Synthetic' },
  { value: 'concrete', label: 'Concrete' },
  { value: 'asphalt', label: 'Asphalt' },
];

const COURT_TYPES: { value: CourtType; label: string }[] = [
  { value: 'indoor', label: 'Indoor' },
  { value: 'outdoor', label: 'Outdoor' },
  { value: 'covered', label: 'Covered' },
];

const AMENITIES: { value: Amenity; label: string }[] = [
  { value: 'lights', label: 'Lights' },
  { value: 'heating', label: 'Heating' },
  { value: 'air_conditioning', label: 'Air Conditioning' },
  { value: 'changing_rooms', label: 'Changing Rooms' },
  { value: 'showers', label: 'Showers' },
  { value: 'lockers', label: 'Lockers' },
  { value: 'parking', label: 'Parking' },
  { value: 'water_fountain', label: 'Water Fountain' },
  { value: 'seating', label: 'Seating' },
  { value: 'scoreboard', label: 'Scoreboard' },
  { value: 'equipment_rental', label: 'Equipment Rental' },
  { value: 'coaching_available', label: 'Coaching Available' },
  { value: 'wifi', label: 'WiFi' },
];

const PAGE_SIZE = 12;

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [courts, setCourts] = useState<Court[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(() => {
    const lat = Number(searchParams.get('lat'));
    const lng = Number(searchParams.get('lng'));
    return searchParams.get('lat') && searchParams.get('lng') && Number.isFinite(lat) && Number.isFinite(lng)
      ? { lat, lng }
      : null;
  });

  // Filters live in the URL so a result set can be shared and restored.
  const selectedSport = (searchParams.get('sportType') as SportType | null) || 'all';
  const page = Math.max(1, Number(searchParams.get('page') || '1'));

  const buildParams = useCallback(() => {
    const params: Record<string, any> = { page, pageSize: PAGE_SIZE };

    if (selectedSport !== 'all') params.sportType = selectedSport;

    const courtType = searchParams.get('courtType');
    if (courtType) params.courtType = courtType;

    const surface = searchParams.get('surface');
    if (surface) params.surface = surface;

    const amenities = searchParams.getAll('amenities');
    if (amenities.length) params.amenities = amenities;

    const priceMin = searchParams.get('priceMin');
    if (priceMin) params.priceMin = Number(priceMin);

    const priceMax = searchParams.get('priceMax');
    if (priceMax) params.priceMax = Number(priceMax);

    const date = searchParams.get('date');
    if (date) params.date = date;

    const startTime = searchParams.get('startTime');
    if (startTime) params.startTime = startTime;

    const endTime = searchParams.get('endTime');
    if (endTime) params.endTime = endTime;

    const radius = searchParams.get('radius');
    if (radius) params.radius = Number(radius);

    if (userLocation) {
      params.lat = userLocation.lat;
      params.lng = userLocation.lng;
    }

    const sort = searchParams.get('sort');
    if (sort) params.sort = sort;

    if (searchParams.get('isVerified') === 'true') params.isVerified = true;
    if (searchParams.get('hasAvailability') === 'true') params.hasAvailability = true;

    return params;
  }, [page, selectedSport, searchParams, userLocation]);

  const latestRequest = useRef(0);

  const loadCourts = useCallback(async () => {
    const request_id = ++latestRequest.current;
    setLoading(true);
    setFailed(false);
    try {
      const response = await api.courts.list(buildParams());
      if (request_id !== latestRequest.current) return;
      setCourts(response.data);
      setTotal(response.total);
      setTotalPages(response.totalPages);
    } catch {
      if (request_id === latestRequest.current) setFailed(true);
    } finally {
      if (request_id === latestRequest.current) setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    loadCourts();
  }, [loadCourts]);

  useEffect(() => {
    if (!searchParams.get('sort')) {
      const newParams = new URLSearchParams(searchParams);
      newParams.set('sort', 'rating');
      setSearchParams(newParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const updateParams = (mutate: (params: URLSearchParams) => void) => {
    const newParams = new URLSearchParams(searchParams);
    mutate(newParams);
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const applyFilter = (params: URLSearchParams, key: string, value: string | string[] | null) => {
    if (value === null || value === '' || (Array.isArray(value) && value.length === 0)) {
      params.delete(key);
    } else if (Array.isArray(value)) {
      params.delete(key);
      value.forEach(v => params.append(key, v));
    } else {
      params.set(key, value);
    }
  };

  const handleFilterChange = (key: string, value: string | string[] | null) => {
    updateParams(params => applyFilter(params, key, value));
  };

  // Several keys in one update, so a second change cannot overwrite the first.
  const handleFiltersChange = (changes: Record<string, string | string[] | null>) => {
    updateParams(params => {
      Object.entries(changes).forEach(([key, value]) => applyFilter(params, key, value));
    });
  };

  const handleSportChange = (sport: SportType | 'all') => {
    updateParams(params => {
      if (sport === 'all') params.delete('sportType');
      else params.set('sportType', sport);
    });
  };

  const handleLocationFound = (coords: Coordinates) => {
    setUserLocation(coords);
    updateParams(params => {
      params.set('lat', String(coords.lat));
      params.set('lng', String(coords.lng));
      params.set('radius', '10');
    });
  };

  const clearFilters = () => {
    setUserLocation(null);
    setSearchParams({ page: '1', sort: 'rating' });
  };

  const goToPage = (next: number) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', String(next));
    setSearchParams(newParams);
    window.scrollTo({ top: 0 });
  };

  const activeFilterCount = Array.from(searchParams.entries()).filter(
    ([key]) => !['page', 'sort', 'sportType'].includes(key)
  ).length;
  const hasActiveFilters = activeFilterCount > 0 || selectedSport !== 'all';
  const activeSportLabel = SPORTS.find(s => s.type === selectedSport)?.label;

  return (
    <div className="explore-page">
      <div className="container">
        <div className="explore-header">
          <h1>Explore Courts</h1>
          <p className="explore-subtitle">
            {total > 0
              ? `Found ${total} Court${total !== 1 ? 's' : ''}${activeSportLabel ? ` for ${activeSportLabel}` : ''}`
              : loading
                ? 'Loading Courts'
                : 'No Courts Found'}
          </p>
        </div>

        <div className="explore-toolbar">
          <div className="toolbar-left">
            <SportFilter
              sports={SPORTS}
              selectedSport={selectedSport}
              onSelect={handleSportChange}
            />
          </div>
          <div className="toolbar-right">
            <label className="select-wrapper">
              <span className="visually-hidden">Sort Courts</span>
              <select
                value={searchParams.get('sort') || 'rating'}
                onChange={e => {
                  const newParams = new URLSearchParams(searchParams);
                  newParams.set('sort', e.target.value);
                  newParams.set('page', '1');
                  setSearchParams(newParams);
                }}
                className="select"
              >
                <option value="rating">Highest Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="distance">Nearest First</option>
                <option value="newest">Newest</option>
              </select>
            </label>
            <button
              type="button"
              className={`btn btn-sm ${filtersOpen ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setFiltersOpen(open => !open)}
              aria-expanded={filtersOpen}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
              </svg>
              Filters
              {activeFilterCount > 0 && <span className="filter-badge">{activeFilterCount}</span>}
            </button>
          </div>
        </div>

        <div className="explore-main">
          {loading && courts.length === 0 ? (
            <BalancedGrid busy>
              {[...Array(PAGE_SIZE)].map((_, i) => (
                <div key={i} className="skeleton-card">
                  <div className="skeleton skeleton-image" />
                  <div className="skeleton skeleton-title" />
                  <div className="skeleton skeleton-line" />
                </div>
              ))}
            </BalancedGrid>
          ) : failed ? (
            <div className="empty-state">
              <h3 className="empty-state-title">Could Not Load Courts</h3>
              <p className="empty-state-message">Check Your Connection and Try Again.</p>
              <button type="button" className="btn btn-primary" onClick={loadCourts}>
                Try Again
              </button>
            </div>
          ) : courts.length === 0 ? (
            <div className="empty-state">
              <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <h3 className="empty-state-title">No Courts Found</h3>
              <p className="empty-state-message">
                Try Adjusting Your Filters or Search in a Different Area.
              </p>
              {hasActiveFilters && (
                <button type="button" className="btn btn-outline" onClick={clearFilters}>
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <>
              <BalancedGrid busy={loading}>
                {courts.map(court => (
                  <CourtCard key={court.id} court={court} />
                ))}
              </BalancedGrid>
              {totalPages > 1 && (
                <nav className="pagination" aria-label="Pagination">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => goToPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                    aria-label="Previous Page"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                  </button>
                  <span className="pagination-info" aria-current="page">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => goToPage(Math.min(totalPages, page + 1))}
                    disabled={page === totalPages}
                    aria-label="Next Page"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>

      <FiltersPanel
        isOpen={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        selectedSport={selectedSport}
        onSportChange={handleSportChange}
        sports={SPORTS}
        surfaces={SURFACES}
        courtTypes={COURT_TYPES}
        amenities={AMENITIES}
        searchParams={searchParams}
        onFilterChange={handleFilterChange}
        onFiltersChange={handleFiltersChange}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        userLocation={userLocation}
        onLocationFound={handleLocationFound}
      />
    </div>
  );
}
