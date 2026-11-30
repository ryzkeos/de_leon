import { useEffect, useMemo, useState } from 'react';
import { MapView, type MapFit, type MapPin } from './MapView';
import { api } from '@/lib/api';
import { DEFAULT_CENTER, formatDistance } from '@/lib/geo';
import type { OsmCandidate, OsmSnapResponse, OsmStatus } from '@/types';

interface LocationPickerProps {
  value: { lat: number; lng: number };
  /** Called for a map click, a dragged pin, "use my location" or a picked OSM place. */
  onSelect: (lat: number, lng: number, place?: OsmCandidate) => void;
  disabled?: boolean;
}

export function LocationPicker({ value, onSelect, disabled = false }: LocationPickerProps) {
  const hasValue = value.lat !== 0 || value.lng !== 0;
  const [status, setStatus] = useState<OsmStatus | null>(null);
  const [candidates, setCandidates] = useState<OsmCandidate[]>([]);
  const [showPlaces, setShowPlaces] = useState(true);
  const [snap, setSnap] = useState<OsmSnapResponse | null>(null);
  const [fit, setFit] = useState<MapFit | undefined>(undefined);
  const [geoError, setGeoError] = useState('');

  useEffect(() => {
    api.osm.status().then(setStatus).catch(() => setStatus(null));
    api.osm.candidates().then(result => setCandidates(result.data)).catch(() => setCandidates([]));
  }, []);

  useEffect(() => {
    if (hasValue || !status || (fit && fit.key !== 'bbox')) return;
    // Start on the sports places from the map data, else on the imported area.
    if (candidates.length > 0) {
      setFit({ key: 'places', mode: 'all' });
    } else if (status.bbox) {
      const box = status.bbox;
      setFit({ key: 'bbox', mode: 'point', point: [(box.south + box.north) / 2, (box.west + box.east) / 2], zoom: 14 });
    }
  }, [status, candidates.length, fit, hasValue]);

  useEffect(() => {
    if (!status?.ready || !hasValue) {
      setSnap(null);
      return;
    }
    const timer = setTimeout(() => {
      api.osm.snap(value.lat, value.lng, 'walk').then(setSnap).catch(() => setSnap(null));
    }, 400);
    return () => clearTimeout(timer);
  }, [status?.ready, hasValue, value.lat, value.lng]);

  const pins = useMemo<MapPin[]>(() => {
    const list: MapPin[] = [];
    if (showPlaces && !disabled) {
      candidates.forEach(place =>
        list.push({
          id: `${place.osmType}-${place.osmId}`,
          lat: place.lat,
          lng: place.lng,
          kind: place.listed ? 'candidate-listed' : 'candidate',
          title: `${place.name || 'Unnamed sports place'}${place.listed ? ' (already listed)' : ''}`,
          onClick: () => {
            onSelect(place.lat, place.lng, place);
            setFit({ key: `place-${place.osmType}-${place.osmId}`, mode: 'point', point: [place.lat, place.lng], zoom: 17 });
          },
        }),
      );
    }
    if (hasValue) {
      list.push({
        id: 'court-location',
        lat: value.lat,
        lng: value.lng,
        kind: 'pick',
        title: 'Court location. Drag to adjust.',
        draggable: !disabled,
        onDragEnd: (lat, lng) => onSelect(lat, lng),
      });
    }
    return list;
  }, [candidates, showPlaces, disabled, hasValue, value.lat, value.lng, onSelect]);

  const useMyLocation = () => {
    setGeoError('');
    if (!navigator.geolocation) {
      setGeoError('Your browser cannot share a location.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      position => {
        const { latitude, longitude } = position.coords;
        onSelect(latitude, longitude);
        setFit({ key: `gps-${Date.now()}`, mode: 'point', point: [latitude, longitude], zoom: 17 });
      },
      () => setGeoError('Could not read your location. Check the browser permission.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const center: [number, number] = hasValue ? [value.lat, value.lng] : DEFAULT_CENTER;
  let note: { tone: 'info' | 'warning' | 'success'; text: string } | null = null;
  if (status && !status.ready) {
    note = { tone: 'info', text: 'Map data has not been imported yet, so directions are off. Put OSM JSON files in the osm folder and run npm run seed:info. You can still place the court.' };
  } else if (status?.ready && hasValue && snap) {
    if (!snap.covered || !snap.snap) {
      note = { tone: 'warning', text: 'No mapped road or path within 1 km of this spot. The finder cannot give directions here.' };
    } else if (snap.snap.distanceM > 300) {
      note = { tone: 'warning', text: `The nearest mapped road is ${formatDistance(snap.snap.distanceM)} away. Players will get a long last stretch off the map.` };
    } else {
      note = { tone: 'success', text: `On the map. Nearest road: ${snap.snap.streetName || 'unnamed road'}, ${formatDistance(snap.snap.distanceM)} away.` };
    }
  }

  return (
    <div className="location-picker">
      <div className="location-picker-bar">
        <button type="button" className="btn btn-outline btn-sm" onClick={useMyLocation} disabled={disabled}>
          Use My Location
        </button>
        {candidates.length > 0 && (
          <label className="map-toggle">
            <input type="checkbox" checked={showPlaces} onChange={event => setShowPlaces(event.target.checked)} disabled={disabled} />
            Show Sports Places From the Map ({candidates.length})
          </label>
        )}
      </div>
      <MapView
        className="location-picker-map"
        pins={pins}
        center={center}
        zoom={hasValue ? 16 : 13}
        fit={fit}
        onMapClick={disabled ? undefined : (lat, lng) => onSelect(lat, lng)}
        ariaLabel="Map for placing the court. Click to set its location."
      />
      <p className="form-hint">Click the map or drag the red pin to set the court location.{candidates.length > 0 ? ' Click a diamond to use a sports place from the map data (green ones are already listed).' : ''}</p>
      {geoError && <p className="map-note map-note-warning" role="alert">{geoError}</p>}
      {note && <p className={`map-note map-note-${note.tone}`} role="status">{note.text}</p>}
    </div>
  );
}
