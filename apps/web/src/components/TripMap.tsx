import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapPoint {
  lat: number;
  lng: number;
  label?: string;
  type: 'pickup' | 'destination' | 'driver' | 'vehicle';
}

interface TripMapProps {
  pickup?: { lat: number; lng: number } | null;
  destination?: { lat: number; lng: number } | null;
  driver?: { lat: number; lng: number } | null;
  route?: Array<[number, number]>;
  height?: number | string;
  fitBounds?: boolean;
  interactive?: boolean;
}

const DEFAULT_CENTER: [number, number] = [11.0168, 76.9558]; // Coimbatore

function makeIcon(color: string, glyph: string) {
  return L.divIcon({
    className: '',
    html: `<div style="
      width: 34px; height: 34px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
      background: ${color}; border: 2px solid #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.25);
      display: flex; align-items: center; justify-content: center;
    "><span style="transform: rotate(45deg); font-size: 16px; line-height: 1;">${glyph}</span></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 30],
  });
}

const PICKUP_ICON = makeIcon('#0F766E', '📍');
const DEST_ICON = makeIcon('#DC2626', '🏁');
const DRIVER_ICON = makeIcon('#2563EB', '🚙');

function FitBounds({ points }: { points: Array<[number, number]> }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 14);
      return;
    }
    map.fitBounds(L.latLngBounds(points), { padding: [40, 40] });
  }, [map, JSON.stringify(points)]);
  return null;
}

export function TripMap({
  pickup,
  destination,
  driver,
  route,
  height = 320,
  fitBounds = true,
  interactive = true,
}: TripMapProps) {
  const points = useMemo(() => {
    const pts: Array<[number, number]> = [];
    if (pickup) pts.push([pickup.lat, pickup.lng]);
    if (destination) pts.push([destination.lat, destination.lng]);
    if (driver) pts.push([driver.lat, driver.lng]);
    if (route && route.length) pts.push(...route);
    return pts;
  }, [pickup, destination, driver, route]);

  const center: [number, number] = points[0] ?? DEFAULT_CENTER;

  return (
    <div style={{ height, width: '100%', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
      <MapContainer
        center={center}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
        zoomControl={interactive}
        dragging={interactive}
        scrollWheelZoom={interactive}
        touchZoom={interactive}
        doubleClickZoom={interactive}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {pickup && <Marker position={[pickup.lat, pickup.lng]} icon={PICKUP_ICON}><Popup>Pickup</Popup></Marker>}
        {destination && <Marker position={[destination.lat, destination.lng]} icon={DEST_ICON}><Popup>Destination</Popup></Marker>}
        {driver && <Marker position={[driver.lat, driver.lng]} icon={DRIVER_ICON}><Popup>Driver</Popup></Marker>}
        {route && route.length > 1 && (
          <Polyline positions={route} pathOptions={{ color: '#0F766E', weight: 4, opacity: 0.75 }} />
        )}
        {fitBounds && <FitBounds points={points} />}
      </MapContainer>
    </div>
  );
}
