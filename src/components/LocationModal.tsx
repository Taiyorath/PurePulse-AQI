import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Search, Crosshair, AlertCircle } from 'lucide-react';
import { searchStations } from '../services/LocationService';
import { useTheme } from '../hooks/useTheme';

interface LocationModalProps {
  isOpen: boolean;
  permissionDenied: boolean;
  onLocationSelected: (city: string) => void;
  onRequestGPS: () => void;
  isDetecting: boolean;
}

const LocationModal: React.FC<LocationModalProps> = ({
  isOpen, permissionDenied, onLocationSelected, onRequestGPS, isDetecting,
}) => {
  const { isLight } = useTheme();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Array<{ name: string; aqi: string; uid: number }>>([]);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      const r = await searchStations(query);
      setResults(r.slice(0, 8));
      setSearching(false);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const handleSelect = (name: string) => {
    setQuery('');
    setResults([]);
    onLocationSelected(name);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) handleSelect(query.trim());
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            position: 'fixed',
            inset: 0,
            background: isLight ? 'rgba(15, 23, 42, 0.32)' : 'rgba(2, 6, 23, 0.78)',
            zIndex: 999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(10px)',
            padding: 20,
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', damping: 26, stiffness: 280 }}
            className="bento-card p-5 sm:p-8"
            style={{
              borderRadius: 24,
              maxWidth: 440,
              width: '100%',
              boxShadow: 'var(--shadow-float)',
            }}
          >
            {/* Icon */}
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: 16,
                margin: '0 auto 18px',
                background: permissionDenied
                  ? isLight ? '#FEF2F2' : 'rgba(239,68,68,0.16)'
                  : isLight ? '#EFF6FF' : 'rgba(59,130,246,0.16)',
                color: permissionDenied ? '#EF4444' : 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {permissionDenied ? <AlertCircle size={26} /> : <MapPin size={26} />}
            </div>

            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>
                {permissionDenied ? 'Location Access Blocked' : 'Set Your Location'}
              </h2>
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0 }}>
                {permissionDenied
                  ? 'GPS was blocked. Search for your city below to load real-time AQI data.'
                  : 'PurePulse uses your location to surface hyperlocal AQI readings and health alerts.'}
              </p>
            </div>

            {!permissionDenied && (
              <button
                type="button"
                onClick={onRequestGPS}
                disabled={isDetecting}
                className="btn-primary"
                style={{ width: '100%', height: 44, marginBottom: 18 }}
              >
                {isDetecting ? (
                  <>
                    <div className="spinner" style={{ borderTopColor: '#FFFFFF' }} />
                    <span>Detecting location...</span>
                  </>
                ) : (
                  <>
                    <Crosshair size={17} />
                    <span>Use My GPS Location</span>
                  </>
                )}
              </button>
            )}

            {!permissionDenied && (
              <div className="divider" style={{ marginBottom: 18 }}>
                or enter manually
              </div>
            )}

            <form onSubmit={handleManualSubmit} style={{ position: 'relative' }}>
              <div style={{ position: 'relative' }}>
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Type your city (e.g. Mysuru, Pune, Chennai...)"
                  className="input-clean"
                  style={{ paddingRight: 40 }}
                />
                {searching ? (
                  <div
                    className="spinner"
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16 }}
                  />
                ) : (
                  <Search
                    size={16}
                    style={{
                      position: 'absolute',
                      right: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                      pointerEvents: 'none',
                    }}
                  />
                )}
              </div>

              {results.length > 0 && (
                <div
                  className="bento-card"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    marginTop: 6,
                    borderRadius: 14,
                    boxShadow: 'var(--shadow-float)',
                    zIndex: 200,
                    overflow: 'hidden',
                  }}
                >
                  {results.map((r, i) => {
                    const aqiNum = parseInt(r.aqi);
                    const aqiColor = isNaN(aqiNum)
                      ? 'var(--text-muted)'
                      : aqiNum <= 50
                      ? '#10B981'
                      : aqiNum <= 100
                      ? '#F59E0B'
                      : aqiNum <= 150
                      ? '#F97316'
                      : '#EF4444';
                    return (
                      <button
                        key={r.uid}
                        type="button"
                        onClick={() => handleSelect(r.name)}
                        style={{
                          width: '100%',
                          padding: '11px 14px',
                          textAlign: 'left',
                          background: 'transparent',
                          border: 'none',
                          borderBottom: i < results.length - 1 ? '1px solid var(--border)' : 'none',
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          fontFamily: 'inherit',
                          fontSize: 13,
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <MapPin size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</span>
                        </span>
                        {!isNaN(aqiNum) && (
                          <span
                            className="tabular-nums"
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              color: aqiColor,
                              background: `${aqiColor}18`,
                              padding: '2px 8px',
                              borderRadius: 999,
                              flexShrink: 0,
                            }}
                          >
                            AQI {aqiNum}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {query.trim().length > 1 && results.length === 0 && !searching && (
                <button
                  type="submit"
                  className="btn-secondary"
                  style={{ width: '100%', marginTop: 8, color: 'var(--accent)' }}
                >
                  Search &ldquo;{query.trim()}&rdquo; →
                </button>
              )}
            </form>

            {permissionDenied && (
              <div
                style={{
                  marginTop: 18,
                  padding: '11px 13px',
                  background: isLight ? '#FEF2F2' : 'rgba(239,68,68,0.1)',
                  border: '1px solid rgba(239,68,68,0.25)',
                  borderRadius: 12,
                }}
              >
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>
                  Tip: Click the lock icon in your browser address bar → Site settings → Location → Allow.
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LocationModal;
