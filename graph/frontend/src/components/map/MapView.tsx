import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export type PinKind = 'court' | 'selected' | 'origin' | 'pick' | 'candidate' | 'candidate-listed';

export interface MapPin {
  id: string;
  lat: number;
  lng: number;
  kind: PinKind;
  title?: string;
  draggable?: boolean;
  onClick?: () => void;
  onDragEnd?: (lat: number, lng: number) => void;
}

export interface MapRoute {
  line: [number, number][];
  /** Straight pieces between the clicked point and the nearest road, drawn dashed. */
  connectors?: [number, number][][];
}

export interface MapFit {
  key: string | number;
  mode: 'route' | 'pins' | 'all' | 'point';
  point?: [number, number];
  zoom?: number;
}

interface MapViewProps {
  pins: MapPin[];
  route?: MapRoute | null;
  center: [number, number];
  zoom?: number;
  fit?: MapFit;
  onMapClick?: (lat: number, lng: number) => void;
  className?: string;
  ariaLabel: string;
}

const TILE_URL = (import.meta.env.VITE_TILE_URL as string | undefined) || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const PIN_SVG =
  '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" fill="currentColor" stroke-width="1.5" style="stroke:var(--on_map)"/><circle cx="12" cy="10" r="3" style="fill:var(--on_map)"/></svg>';

function iconFor(kind: PinKind): L.DivIcon {
  if (kind === 'origin') {
    return L.divIcon({ className: 'map-pin-icon', html: '<span class="map-dot"></span>', iconSize: [22, 22], iconAnchor: [11, 11] });
  }
  if (kind === 'candidate' || kind === 'candidate-listed') {
    return L.divIcon({ className: 'map-pin-icon', html: `<span class="map-pin map-pin-${kind}"><span class="map-diamond"></span></span>`, iconSize: [18, 18], iconAnchor: [9, 9] });
  }
  return L.divIcon({ className: 'map-pin-icon', html: `<span class="map-pin map-pin-${kind}">${PIN_SVG}</span>`, iconSize: [34, 40], iconAnchor: [17, 36] });
}

export function MapView({ pins, route, center, zoom = 13, fit, onMapClick, className = '', ariaLabel }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pinLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const clickRef = useRef(onMapClick);
  clickRef.current = onMapClick;
  const pinsRef = useRef(pins);
  pinsRef.current = pins;
  const routeRef = useRef(route);
  routeRef.current = route;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const map = L.map(container, { zoomControl: true, attributionControl: true }).setView(center, zoom);
    L.tileLayer(TILE_URL, { maxZoom: 19, attribution: ATTRIBUTION }).addTo(map);
    pinLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    map.on('click', (event: L.LeafletMouseEvent) => clickRef.current?.(event.latlng.lat, event.latlng.lng));
    mapRef.current = map;

    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
    // The map is created once; later center changes go through `fit`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const layer = pinLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    const order: Record<PinKind, number> = { 'candidate-listed': 0, candidate: 1, court: 2, pick: 3, selected: 4, origin: 5 };
    [...pins]
      .sort((a, b) => order[a.kind] - order[b.kind])
      .forEach(pin => {
        const marker = L.marker([pin.lat, pin.lng], {
          icon: iconFor(pin.kind),
          title: pin.title,
          alt: pin.title,
          draggable: Boolean(pin.draggable),
          keyboard: Boolean(pin.onClick),
          zIndexOffset: order[pin.kind] * 100,
        });
        if (pin.onClick) marker.on('click', () => pin.onClick?.());
        if (pin.onDragEnd) {
          marker.on('dragend', () => {
            const at = marker.getLatLng();
            pin.onDragEnd?.(at.lat, at.lng);
          });
        }
        marker.addTo(layer);
      });
  }, [pins]);

  useEffect(() => {
    const layer = routeLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!route || route.line.length === 0) return;
    route.connectors?.forEach(connector => L.polyline(connector, { className: 'route-connector', interactive: false }).addTo(layer));
    L.polyline(route.line, { className: 'route-casing', interactive: false }).addTo(layer);
    L.polyline(route.line, { className: 'route-line', interactive: false }).addTo(layer);
  }, [route]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !fit) return;
    if (fit.mode === 'point' && fit.point) {
      map.setView(fit.point, fit.zoom ?? 16);
      return;
    }
    const points: [number, number][] = [];
    if (fit.mode === 'route' && routeRef.current) {
      points.push(...routeRef.current.line, ...(routeRef.current.connectors ?? []).flat());
    }
    if (points.length === 0) {
      pinsRef.current
        .filter(pin => fit.mode === 'all' || (pin.kind !== 'candidate' && pin.kind !== 'candidate-listed'))
        .forEach(pin => points.push([pin.lat, pin.lng]));
    }
    if (points.length === 1) map.setView(points[0], fit.zoom ?? 16);
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 17 });
  }, [fit?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={containerRef} className={`map-view ${className}`} role="application" aria-label={ariaLabel} />;
}
