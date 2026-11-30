import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapView, type MapFit, type MapPin, type MapRoute } from '@/components/map/MapView';
import { api, ApiError } from '@/lib/api';
import { DEFAULT_CENTER, formatDistance, formatTravelTime } from '@/lib/geo';
import { SPORT_TYPES, sportLabel } from '@/lib/format';
import type { Court, NearbyCourt, OsmStatus, RoadRoute, SportType, TravelMode } from '@/types';

type Origin = { lat: number; lng: number; source: 'gps' | 'map' };

const ARROWS: Record<string, string> = {
  depart: '↑', straight: '↑', slight_left: '↖', slight_right: '↗', left: '←', right: '→', sharp_left: '↙', sharp_right: '↘', uturn: '↩', arrive: '⚑',
};

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError || error instanceof Error ? error.message : fallback;
}

export function FinderPage() {
  const [params] = useSearchParams();
  const courtParam = params.get('court');

  const [status, setStatus] = useState<OsmStatus | null>(null);
  const [mode, setMode] = useState<TravelMode>('walk');
  const [sport, setSport] = useState<SportType | ''>('');
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [results, setResults] = useState<NearbyCourt[]>([]);
  const [considered, setConsidered] = useState(0);
  const [loadingResults, setLoadingResults] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(courtParam);
  const [paramCourt, setParamCourt] = useState<Court | null>(null);
  const [route, setRoute] = useState<RoadRoute | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [error, setError] = useState('');
  const [routeError, setRouteError] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [fit, setFit] = useState<MapFit | undefined>(undefined);
  const resultsRequest = useRef(0);
  const routeRequest = useRef(0);

  useEffect(() => {
    api.osm.status().then(setStatus).catch(() => setStatus(null));
  }, []);

  useEffect(() => {
    if (!courtParam) return;
    api.courts
      .get(courtParam)
      .then(court => {
        setParamCourt(court);
        if (court.coordinates && (court.coordinates.lat || court.coordinates.lng)) {
          setFit(current => current ?? { key: 'param-court', mode: 'point', point: [court.coordinates.lat, court.coordinates.lng], zoom: 15 });
        }
      })
      .catch(() => setParamCourt(null));
  }, [courtParam]);

  useEffect(() => {
    const box = status?.bbox;
    if (box && !courtParam) setFit(current => current ?? { key: 'bbox', mode: 'point', point: [(box.south + box.north) / 2, (box.west + box.east) / 2], zoom: 13 });
  }, [status, courtParam]);

  useEffect(() => {
    if (!origin || !status?.ready) {
      resultsRequest.current += 1;
      setResults([]);
      setLoadingResults(false);
      return;
    }
    const id = ++resultsRequest.current;
    setLoadingResults(true);
    setError('');
    api.osm
      .nearbyCourts({ lat: origin.lat, lng: origin.lng, mode, sportType: sport || undefined, limit: 12 })
      .then(response => {
        if (id !== resultsRequest.current) return;
        setResults(response.data);
        setConsidered(response.considered);
        setSelectedId(current =>
          current && (current === courtParam || response.data.some(court => court.id === current)) ? current : response.data[0]?.id ?? null,
        );
      })
      .catch(err => {
        if (id !== resultsRequest.current) return;
        setResults([]);
        setError(errorMessage(err, 'Could not search for courts.'));
      })
      .finally(() => {
        if (id === resultsRequest.current) setLoadingResults(false);
      });
  }, [origin, mode, sport, status?.ready, courtParam]);

  useEffect(() => {
    if (!origin || !selectedId || !status?.ready) {
      routeRequest.current += 1;
      setRoute(null);
      setRouteError('');
      setLoadingRoute(false);
      return;
    }
    const id = ++routeRequest.current;
    setLoadingRoute(true);
    setRouteError('');
    api.osm
      .route({ fromLat: origin.lat, fromLng: origin.lng, courtId: selectedId, mode })
      .then(response => {
        if (id !== routeRequest.current) return;
        setRoute(response);
        setFit({ key: `route-${id}`, mode: 'route' });
      })
      .catch(err => {
        if (id !== routeRequest.current) return;
        setRoute(null);
        setRouteError(errorMessage(err, 'Could not find a route.'));
      })
      .finally(() => {
        if (id === routeRequest.current) setLoadingRoute(false);
      });
  }, [origin, selectedId, mode, status?.ready]);

  const setStart = useCallback((lat: number, lng: number) => setOrigin({ lat, lng, source: 'map' }), []);

  const useMyLocation = () => {
    setError('');
    if (!navigator.geolocation) {
      setError('Your browser cannot share a location. Click the map to set your start instead.');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      position => {
        setGeoLoading(false);
        const { latitude, longitude } = position.coords;
        setOrigin({ lat: latitude, lng: longitude, source: 'gps' });
        setFit({ key: `gps-${Date.now()}`, mode: 'point', point: [latitude, longitude], zoom: 15 });
      },
      () => {
        setGeoLoading(false);
        setError('Could not read your location. Check the browser permission, or click the map to set your start.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const selectedCourt = useMemo(() => {
    const fromResults = results.find(court => court.id === selectedId);
    if (fromResults) return { id: fromResults.id, name: fromResults.name, lat: fromResults.coordinates.lat, lng: fromResults.coordinates.lng };
    if (paramCourt && paramCourt.id === selectedId) return { id: paramCourt.id, name: paramCourt.name, lat: paramCourt.coordinates.lat, lng: paramCourt.coordinates.lng };
    return null;
  }, [results, paramCourt, selectedId]);

  const pins = useMemo<MapPin[]>(() => {
    const list: MapPin[] = results
      .filter(court => court.id !== selectedId)
      .map(court => ({
        id: court.id,
        lat: court.coordinates.lat,
        lng: court.coordinates.lng,
        kind: 'court' as const,
        title: `${court.name}, ${formatDistance(court.distanceM)} away`,
        onClick: () => setSelectedId(court.id),
      }));
    if (selectedCourt && (selectedCourt.lat || selectedCourt.lng)) {
      list.push({ id: `selected-${selectedCourt.id}`, lat: selectedCourt.lat, lng: selectedCourt.lng, kind: 'selected', title: selectedCourt.name });
    }
    if (origin) list.push({ id: 'origin', lat: origin.lat, lng: origin.lng, kind: 'origin', title: origin.source === 'gps' ? 'Your location' : 'Your start point' });
    return list;
  }, [results, selectedId, selectedCourt, origin]);

  const mapRoute = useMemo<MapRoute | null>(() => {
    if (!route) return null;
    const connectors: [number, number][][] = [];
    if (route.start.offsetM > 1) connectors.push([[route.start.lat, route.start.lng], [route.start.snapLat, route.start.snapLng]]);
    if (route.end.offsetM > 1) connectors.push([[route.end.snapLat, route.end.snapLng], [route.end.lat, route.end.lng]]);
    return { line: route.geometry, connectors };
  }, [route]);

  const modeWord = mode === 'walk' ? 'walk' : 'drive';
  const center: [number, number] = status?.bbox
    ? [(status.bbox.south + status.bbox.north) / 2, (status.bbox.west + status.bbox.east) / 2]
    : DEFAULT_CENTER;

  const originText = origin
    ? origin.source === 'gps'
      ? 'Starting From Your Location'
      : 'Starting From the Point You Picked'
    : null;

  return (
    <div className="container finder-page">
      <div className="finder">
        <aside className="finder-panel" aria-label="Court finder">
          <header className="finder-header">
            <h1 className="finder-title">Find a Court by Road</h1>
            <p className="finder-sub">Courts ranked by the real shortest route, not the straight line.</p>
          </header>

          {status && !status.ready && (
            <p className="map-note map-note-info" role="status">
              Map data has not been imported yet. An admin needs to put OSM JSON files in the osm folder and run npm run seed:info.
            </p>
          )}

          <div className="finder-controls">
            <div className="segmented" role="group" aria-label="Travel mode">
              {(['walk', 'drive'] as TravelMode[]).map(option => (
                <button key={option} type="button" aria-pressed={mode === option} onClick={() => setMode(option)}>
                  {option === 'walk' ? 'Walk' : 'Drive'}
                </button>
              ))}
            </div>
            <div className="select-wrapper">
              <select className="select" value={sport} onChange={event => setSport(event.target.value as SportType | '')} aria-label="Sport">
                <option value="">All Sports</option>
                {SPORT_TYPES.map(type => (
                  <option key={type} value={type}>{sportLabel(type)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="finder-origin">
            <button type="button" className="btn btn-primary finder-origin-button" onClick={useMyLocation} disabled={geoLoading}>
              {geoLoading ? 'Locating...' : 'Use My Location'}
            </button>
            {origin ? (
              <div className="finder-origin-status">
                <span className="finder-origin-text" title={originText ?? undefined}>{originText}</span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setOrigin(null); setRoute(null); setSelectedId(courtParam); }}>
                  Clear
                </button>
              </div>
            ) : (
              <>
                <div className="finder-or" role="separator" aria-label="or"><span>or</span></div>
                <p className="finder-origin-hint">Click the Map to Set Your Location</p>
              </>
            )}
          </div>

          {error && <p className="map-note map-note-warning" role="alert">{error}</p>}

          {route && selectedCourt && (
            <section className="finder-route" aria-label="Directions">
              <div className="finder-route-summary">
                <strong>{formatTravelTime(route.durationS)}</strong>
                <span>{formatDistance(route.distanceM)} {modeWord} to {selectedCourt.name}</span>
              </div>
              {(route.start.offsetM > 100 || route.end.offsetM > 100) && (
                <p className="finder-route-note">
                  {route.start.offsetM > 100 && `Your start is ${formatDistance(route.start.offsetM)} from the nearest mapped road. `}
                  {route.end.offsetM > 100 && `The court is ${formatDistance(route.end.offsetM)} from the nearest mapped road.`}
                </p>
              )}
              <ol className="finder-steps">
                {route.steps.map((step, index) => (
                  <li key={index} className="finder-step">
                    <span className="finder-step-icon" aria-hidden="true">{ARROWS[step.maneuver] ?? '↑'}</span>
                    <span className="finder-step-text">{step.instruction}</span>
                    {step.distanceM > 0 && <span className="finder-step-distance">{formatDistance(step.distanceM)}</span>}
                  </li>
                ))}
              </ol>
            </section>
          )}
          {loadingRoute && !route && <p className="finder-hint" aria-busy="true">Finding the shortest route...</p>}
          {routeError && <p className="map-note map-note-warning" role="alert">{routeError}</p>}

          <section aria-label="Nearest courts" className="finder-results">
            <h2 className="finder-results-title">
              Nearest Courts
              {origin && !loadingResults && results.length > 0 && <span className="finder-count">{results.length} of {considered}</span>}
            </h2>
            {!origin && <p className="finder-hint">Set your start to see the closest courts by {modeWord}ing distance.</p>}
            {origin && loadingResults && results.length === 0 && <p className="finder-hint" aria-busy="true">Searching...</p>}
            {origin && !loadingResults && !error && status?.ready && results.length === 0 && (
              <p className="finder-hint">No courts can be reached from here by {mode === 'walk' ? 'walking' : 'driving'} within 15 km. Try the other mode or all sports.</p>
            )}
            <ul className="finder-list">
              {results.map((court, index) => (
                <li key={court.id}>
                  <button type="button" className={`finder-item ${court.id === selectedId ? 'finder-item-active' : ''}`} onClick={() => setSelectedId(court.id)} aria-pressed={court.id === selectedId}>
                    <span className="finder-rank">{index + 1}</span>
                    <span className="finder-item-main">
                      <span className="finder-item-name">{court.name}</span>
                      <span className="finder-item-meta">{sportLabel(court.sportType)}{court.averageRating ? ` · ${court.averageRating.toFixed(1)} ★` : ''}</span>
                    </span>
                    <span className="finder-item-trip">
                      <strong>{formatDistance(court.distanceM)}</strong>
                      <span>{formatTravelTime(court.durationS)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {selectedCourt && (
              <Link to={`/court/${selectedCourt.id}`} className="btn btn-outline btn-sm finder-view">View {selectedCourt.name}</Link>
            )}
          </section>
        </aside>

        <div className="finder-map-wrap">
          <MapView
            className="finder-map"
            pins={pins}
            route={mapRoute}
            center={center}
            zoom={13}
            fit={fit}
            onMapClick={setStart}
            ariaLabel="Map of courts and your route. Click to set your start point."
          />
          {!origin && <div className="finder-map-hint">Click the map to set your start</div>}
        </div>
      </div>
    </div>
  );
}
