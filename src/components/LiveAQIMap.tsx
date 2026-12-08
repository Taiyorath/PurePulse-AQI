import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useTheme } from '../hooks/useTheme';

export interface MapStationPoint {
  uid: number | string;
  name: string;
  lat: number;
  lng: number;
  aqi: number;
  owmIndex?: number;
  owmLabel?: string;
  pm25?: number | null;
  pm10?: number | null;
  no2?: number | null;
  o3?: number | null;
}

interface LiveAQIMapProps {
  center: [number, number];
  zoom?: number;
  height?: number;
  stations: MapStationPoint[];
  onStationClick?: (station: MapStationPoint) => void;
}

const MapViewportManager: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();

  useEffect(() => {
    const invalidate = () => {
      try {
        map.invalidateSize({ animate: false });
      } catch {
        // Ignore if map unmounted during resize
      }
    };

    invalidate();
    const t1 = window.setTimeout(invalidate, 150);
    const t2 = window.setTimeout(invalidate, 450);

    const container = map.getContainer();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => invalidate()) : null;
    if (ro && container) {
      ro.observe(container);
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      ro?.disconnect();
    };
  }, [map]);

  useEffect(() => {
    try {
      map.setView(center, zoom, { animate: true });
      map.invalidateSize({ animate: false });
    } catch {
      // Ignore if map container is not yet attached
    }
  }, [center, zoom, map]);

  return null;
};

function getAQIMarkerColor(aqi: number): string {
  if (aqi <= 50) return '#10B981';
  if (aqi <= 100) return '#F59E0B';
  if (aqi <= 150) return '#F97316';
  if (aqi <= 200) return '#EF4444';
  if (aqi <= 300) return '#8B5CF6';
  return '#DC2626';
}

type TileStyle = 'clean' | 'street' | 'satellite' | 'dark';

export const LiveAQIMap: React.FC<LiveAQIMapProps> = ({
  center,
  zoom = 12,
  height = 420,
  stations,
  onStationClick,
}) => {
  const { isLight } = useTheme();
  const [tileMode, setTileMode] = useState<TileStyle>(() => (isLight ? 'clean' : 'dark'));

  useEffect(() => {
    setTileMode((prev) => {
      if (prev === 'street' || prev === 'satellite') return prev;
      return isLight ? 'clean' : 'dark';
    });
  }, [isLight]);

  const tileConfigs: Record<TileStyle, { url: string; labelsUrl?: string; attribution: string }> = {
    clean: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      labelsUrl: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
    },
    street: {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    },
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      labelsUrl: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri',
    },
    dark: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      labelsUrl: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
    },
  };

  const activeTile = tileConfigs[tileMode];

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: `clamp(260px, 52vw, ${height}px)`,
        borderRadius: 16,
        overflow: 'hidden',
        border: '1px solid var(--border)',
        background: isLight ? '#E8EDF3' : '#141923',
      }}
    >
      {/* Map Style Switcher Pill */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          zIndex: 450,
          display: 'inline-flex',
          padding: 3,
          borderRadius: 10,
          background: isLight ? 'rgba(255,255,255,0.92)' : 'rgba(22,27,38,0.92)',
          border: '1px solid var(--border)',
          backdropFilter: 'blur(8px)',
          boxShadow: '0 4px 12px rgba(15,23,42,0.12)',
        }}
      >
        {(
          [
            { key: 'clean', label: 'Clean' },
            { key: 'street', label: 'Street' },
            { key: 'satellite', label: 'Satellite' },
            { key: 'dark', label: 'Dark' },
          ] as const
        ).map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setTileMode(m.key)}
            style={{
              padding: '4px 9px',
              borderRadius: 7,
              border: 'none',
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 600,
              fontFamily: 'inherit',
              background: tileMode === m.key ? 'var(--accent)' : 'transparent',
              color: tileMode === m.key ? '#FFFFFF' : 'var(--text-secondary)',
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      <MapContainer
        center={center}
        zoom={zoom}
        style={{ width: '100%', height: '100%' }}
        zoomControl={true}
        scrollWheelZoom={true}
      >
        <MapViewportManager center={center} zoom={zoom} />
        <TileLayer
          key={`base-${tileMode}`}
          url={activeTile.url}
          attribution={activeTile.attribution}
          eventHandlers={{
            tileerror: () => {
              if (tileMode !== 'street') {
                setTileMode('street');
              }
            },
          }}
        />
        {activeTile.labelsUrl && (
          <TileLayer
            key={`labels-${tileMode}`}
            url={activeTile.labelsUrl}
            pane="overlayPane"
          />
        )}

        {stations.map((station) => {
          const color = getAQIMarkerColor(station.aqi);
          return (
            <React.Fragment key={station.uid}>
              <CircleMarker
                center={[station.lat, station.lng]}
                radius={20}
                fillColor={color}
                color={color}
                weight={1}
                opacity={0.35}
                fillOpacity={0.2}
                interactive={false}
              />
              <CircleMarker
                center={[station.lat, station.lng]}
                radius={10}
                fillColor={color}
                color="#FFFFFF"
                weight={2.5}
                opacity={1}
                fillOpacity={0.92}
                eventHandlers={{
                  click: () => onStationClick?.(station),
                }}
              >
                <Popup>
                  <div style={{ padding: 4, minWidth: 180, fontFamily: 'Plus Jakarta Sans, Inter, sans-serif' }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: '#111827', marginBottom: 6 }}>
                      {station.name}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <span style={{ fontSize: 12, color: '#4B5563' }}>US AQI:</span>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: '#FFFFFF',
                          backgroundColor: color,
                          padding: '2px 8px',
                          borderRadius: 6,
                        }}
                      >
                        {station.aqi}
                      </span>
                    </div>
                    {station.owmIndex !== undefined && (
                      <div style={{ fontSize: 11.5, color: '#4B5563', marginBottom: 3 }}>
                        OWM Scale: <strong>{station.owmIndex}/5 ({station.owmLabel || '—'})</strong>
                      </div>
                    )}
                    <div style={{ fontSize: 11.5, color: '#4B5563' }}>
                      PM2.5: {station.pm25 ?? '—'} μg/m³ · PM10: {station.pm10 ?? '—'} μg/m³
                    </div>
                    {(station.no2 !== undefined || station.o3 !== undefined) && (
                      <div style={{ fontSize: 11.5, color: '#4B5563', marginTop: 2 }}>
                        NO₂: {station.no2 ?? '—'} · O₃: {station.o3 ?? '—'} μg/m³
                      </div>
                    )}
                  </div>
                </Popup>
              </CircleMarker>
            </React.Fragment>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default LiveAQIMap;
