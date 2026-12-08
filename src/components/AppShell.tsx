import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Cpu,
  HeartPulse,
  Flame,
  Map as MapIcon,
  Newspaper,
  Plus,
  Calendar,
  Menu,
  X,
  LogOut,
  ChevronRight,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import ThemeToggle from './ThemeToggle';
import { useTheme } from '../hooks/useTheme';
import { KNOWN_CITIES } from '../services/LocationService';
import {
  getOpenWeatherApiKey,
  setOpenWeatherApiKey,
  hasOpenWeatherApiKey,
  validateOpenWeatherKey,
} from '../services/OpenWeatherService';

interface AppShellProps {
  children: React.ReactNode;
  pageTitle?: string;
  userName?: string;
  userLocation?: string;
  onOpenProfile?: () => void;
  onOpenLocationModal?: () => void;
  onSignOut?: () => void;
  onQuickCitySelect?: (city: string) => void;
  headerCenter?: React.ReactNode;
  headerRight?: React.ReactNode;
}

const QUICK_CITIES = [
  { name: 'Mysuru', emoji: '🌿' },
  { name: 'Bangalore', emoji: '⚡' },
  { name: 'Delhi', emoji: '🏛️' },
  { name: 'Mumbai', emoji: '🌊' },
];

export const AppShell: React.FC<AppShellProps> = ({
  children,
  userName,
  userLocation,
  onOpenProfile,
  onOpenLocationModal,
  onSignOut,
  onQuickCitySelect,
  headerCenter,
  headerRight,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLight } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Reactive active city synchronized across all pages
  const [activeCity, setActiveCity] = useState<string>(
    () => localStorage.getItem('pp_city') || userLocation || 'Mysuru'
  );

  // OpenWeather API key modal state
  const [owmKeyReady, setOwmKeyReady] = useState<boolean>(() => hasOpenWeatherApiKey());
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyInput, setKeyInput] = useState<string>(() => getOpenWeatherApiKey());
  const [keyStatus, setKeyStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [validatingKey, setValidatingKey] = useState(false);

  useEffect(() => {
    const onLocChange = (e: Event) => {
      const detail = (e as CustomEvent<{ city?: string }>).detail;
      const nextCity = detail?.city || localStorage.getItem('pp_city') || 'Mysuru';
      setActiveCity(nextCity);
    };
    const onKeyChange = () => setOwmKeyReady(hasOpenWeatherApiKey());

    window.addEventListener('pp_location_changed', onLocChange);
    window.addEventListener('pp_owm_key_changed', onKeyChange);
    return () => {
      window.removeEventListener('pp_location_changed', onLocChange);
      window.removeEventListener('pp_owm_key_changed', onKeyChange);
    };
  }, []);

  useEffect(() => {
    if (userLocation && userLocation !== 'Detecting...') {
      setActiveCity(localStorage.getItem('pp_city') || userLocation);
    }
  }, [userLocation]);

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const generalNav = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'ML Intelligence', path: '/intelligence', icon: Cpu, badge: 'AI' },
    { label: 'Health Advisory', path: '/future-health-advisory', icon: HeartPulse, badge: 'Live' },
  ];

  const monitoringNav = [
    { label: 'Hotspot Detection', path: '/hotspot-detection', icon: Flame },
    { label: 'AQI Map', path: `/air-quality?city=${encodeURIComponent(activeCity)}`, matchPath: '/air-quality', icon: MapIcon },
    { label: 'Air Quality News', path: '/air-quality-news', icon: Newspaper },
  ];

  const isNavActive = (path: string, matchPath?: string) => {
    const target = matchPath || path.split('?')[0];
    return location.pathname === target;
  };

  const handleCityQuickClick = (city: string) => {
    const known = KNOWN_CITIES[city.toLowerCase()];
    setActiveCity(city);
    localStorage.setItem('pp_city', city);
    localStorage.setItem('pp_city_ts', Date.now().toString());
    if (known) {
      localStorage.setItem('pp_city_display', known.display);
      localStorage.setItem('pp_lat', known.lat.toString());
      localStorage.setItem('pp_lng', known.lon.toString());
    }
    window.dispatchEvent(
      new CustomEvent('pp_location_changed', {
        detail: {
          city,
          lat: known?.lat,
          lon: known?.lon,
        },
      })
    );
    if (onQuickCitySelect) {
      onQuickCitySelect(city);
    }
    setMobileOpen(false);
  };

  const handleSaveOwmKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidatingKey(true);
    setKeyStatus(null);
    const trimmed = keyInput.trim();
    if (!trimmed) {
      setOpenWeatherApiKey('');
      setOwmKeyReady(false);
      setKeyStatus({ type: 'ok', msg: 'Cleared custom key. Using Open-Meteo live fallback.' });
      setValidatingKey(false);
      return;
    }

    const res = await validateOpenWeatherKey(trimmed);
    if (res.valid) {
      setOpenWeatherApiKey(trimmed);
      setOwmKeyReady(true);
      setKeyStatus({ type: 'ok', msg: 'OpenWeather Air Pollution API key verified and active!' });
      setTimeout(() => setShowKeyModal(false), 900);
    } else {
      setKeyStatus({
        type: 'err',
        msg: `OpenWeather returned: ${res.error || 'Invalid key'}. Check your key at home.openweathermap.org/api_keys.`,
      });
    }
    setValidatingKey(false);
  };

  const sidebarContent = (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '18px 14px' }}>
      {/* Brand */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 4px', marginBottom: 18 }}>
        <div onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          <BrandLogo size="sm" />
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden"
          style={{
            width: 30,
            height: 30,
            borderRadius: 8,
            border: '1px solid var(--border)',
            background: 'var(--bg-surface)',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={15} />
        </button>
      </div>

      {/* Outlined Pill Action Button */}
      <button
        type="button"
        onClick={() => {
          if (onOpenLocationModal) onOpenLocationModal();
          else navigate('/hotspot-detection');
          setMobileOpen(false);
        }}
        style={{
          width: '100%',
          height: 38,
          borderRadius: 11,
          border: '1px solid var(--border-strong)',
          background: 'var(--bg-surface)',
          color: 'var(--text-primary)',
          fontSize: 13,
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '0 12px',
          cursor: 'pointer',
          marginBottom: 20,
          boxShadow: isLight ? '0 1px 2px rgba(15, 23, 42, 0.04)' : 'none',
          transition: 'all 0.16s ease',
          fontFamily: 'inherit',
        }}
      >
        <span
          style={{
            width: 20,
            height: 20,
            borderRadius: '50%',
            border: '1px solid var(--border-strong)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-secondary)',
          }}
        >
          <Plus size={12} />
        </span>
        <span>{onOpenLocationModal ? 'Set Location' : 'Explore Map'}</span>
      </button>

      {/* Nav Lists */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <div
          style={{
            fontSize: 10.5,
            fontWeight: 700,
            color: 'var(--text-muted)',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            padding: '0 10px',
            marginBottom: 6,
          }}
        >
          General
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginBottom: 18 }}>
          {generalNav.map((item) => {
            const IconComp = item.icon;
            const active = isNavActive(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  setMobileOpen(false);
                }}
                className={`nav-item ${active ? 'active' : ''}`}
                style={{ width: '100%', textAlign: 'left' }}
              >
                <IconComp
                  size={16}
                  style={{
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                    flexShrink: 0,
                  }}
                />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.badge && (
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: active ? 'var(--accent)' : 'var(--text-muted)',
                      background: active ? (isLight ? '#EFF6FF' : 'rgba(59,130,246,0.16)') : 'var(--bg-muted)',
                      padding: '2px 7px',
                      borderRadius: 999,
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div
          style={{
            fontSize: 10.5,
            fontWeight: 700,
            color: 'var(--text-muted)',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            padding: '0 10px',
            marginBottom: 6,
          }}
        >
          Monitoring
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginBottom: 22 }}>
          {monitoringNav.map((item) => {
            const IconComp = item.icon;
            const active = isNavActive(item.path, item.matchPath);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  setMobileOpen(false);
                }}
                className={`nav-item ${active ? 'active' : ''}`}
                style={{ width: '100%', textAlign: 'left' }}
              >
                <IconComp
                  size={16}
                  style={{
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                    flexShrink: 0,
                  }}
                />
                <span style={{ flex: 1 }}>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 10px',
            marginBottom: 6,
          }}
        >
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: 'var(--text-muted)',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            Quick Cities
          </span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {QUICK_CITIES.map((c) => {
            const norm = activeCity.toLowerCase();
            const isSelected =
              norm.includes(c.name.toLowerCase()) ||
              (c.name === 'Bangalore' && norm.includes('bengaluru')) ||
              (c.name === 'Mysuru' && norm.includes('mysore'));
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => handleCityQuickClick(c.name)}
                className={`nav-item ${isSelected ? 'active' : ''}`}
                style={{ width: '100%', textAlign: 'left', padding: '7px 12px', fontSize: 13 }}
              >
                <span style={{ fontSize: 14 }}>{c.emoji}</span>
                <span style={{ flex: 1 }}>{c.name}</span>
                {isSelected && <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#19B5FE' }} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Profile / Auth Footer */}
      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 12 }}>
        {userName ? (
          <>
            <button
              type="button"
              onClick={() => {
                if (onOpenProfile) onOpenProfile();
                setMobileOpen(false);
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                borderRadius: 12,
                border: '1px solid var(--border)',
                background: 'var(--bg-surface)',
                cursor: 'pointer',
                textAlign: 'left',
                fontFamily: 'inherit',
              }}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #1E78FF, #19B5FE)',
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {userName[0]?.toUpperCase() || 'U'}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {userName}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--text-muted)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {activeCity}
                </div>
              </div>
              <ChevronRight size={14} style={{ color: 'var(--text-muted)' }} />
            </button>
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="btn-ghost"
                style={{ width: '100%', marginTop: 6, justifyContent: 'center', fontSize: 12.5 }}
              >
                <LogOut size={13} />
                Sign Out
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/')}
            className="btn-secondary"
            style={{ width: '100%', justifyContent: 'center', fontSize: 12.5 }}
          >
            Dashboard Overview
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div
      className="bg-dot-grid"
      style={{
        minHeight: '100vh',
        display: 'flex',
        color: 'var(--text-primary)',
      }}
    >
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:block"
        style={{
          width: 244,
          flexShrink: 0,
          background: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--border)',
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: 40,
        }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="lg:hidden"
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.35)',
                backdropFilter: 'blur(4px)',
                zIndex: 50,
              }}
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="lg:hidden"
              style={{
                width: 256,
                background: 'var(--bg-sidebar)',
                borderRight: '1px solid var(--border)',
                position: 'fixed',
                top: 0,
                left: 0,
                bottom: 0,
                zIndex: 60,
              }}
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div
        className="lg:ml-[244px]"
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
        }}
      >
        {/* Top Utility Header */}
        <header
          className="px-3 sm:px-6"
          style={{
            minHeight: 58,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            position: 'sticky',
            top: 0,
            zIndex: 30,
            background: isLight ? 'rgba(244, 245, 247, 0.88)' : 'rgba(14, 17, 23, 0.88)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden"
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                border: '1px solid var(--border)',
                background: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Menu size={17} />
            </button>

            <div
              className="hidden sm:flex"
              style={{
                alignItems: 'center',
                gap: 7,
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--text-secondary)',
                whiteSpace: 'nowrap',
              }}
            >
              <Calendar size={14} style={{ color: 'var(--text-muted)' }} />
              <span>{todayLabel}</span>
            </div>
          </div>

          {headerCenter && (
            <div className="hidden sm:flex" style={{ flex: 1, maxWidth: 400, justifyContent: 'center', minWidth: 0 }}>
              {headerCenter}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {headerRight}
            <button
              type="button"
              onClick={() => {
                setKeyInput(getOpenWeatherApiKey());
                setKeyStatus(null);
                setShowKeyModal(true);
              }}
              className="btn-secondary"
              style={{ height: 36, padding: '0 10px', fontSize: 12 }}
              title="Configure OpenWeather API Key"
            >
              {owmKeyReady ? (
                <CheckCircle2 size={14} style={{ color: '#10B981' }} />
              ) : (
                <KeyRound size={14} style={{ color: '#F59E0B' }} />
              )}
              <span className="hidden xl:inline">{owmKeyReady ? 'OpenWeather' : 'OWM Key'}</span>
            </button>
            <ThemeToggle />
            {userName && onOpenProfile && (
              <button
                type="button"
                onClick={onOpenProfile}
                style={{
                  height: 36,
                  padding: '0 8px 0 5px',
                  borderRadius: 999,
                  border: '1px solid var(--border)',
                  background: 'var(--bg-surface)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <span
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #1E78FF, #19B5FE)',
                    color: '#FFFFFF',
                    fontSize: 11,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {userName[0]?.toUpperCase()}
                </span>
                <span
                  className="hidden md:inline"
                  style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}
                >
                  {userName.split(' ')[0]}
                </span>
              </button>
            )}
          </div>
        </header>

        {/* Mobile Search Bar Row (shown below header on xs screens) */}
        {headerCenter && (
          <div
            className="sm:hidden px-3 py-2"
            style={{
              borderBottom: '1px solid var(--border)',
              background: isLight ? 'rgba(244, 245, 247, 0.92)' : 'rgba(14, 17, 23, 0.92)',
              position: 'relative',
              zIndex: 25,
            }}
          >
            {headerCenter}
          </div>
        )}

        {/* Page Content */}
        <main className="px-3.5 py-4 sm:px-6 sm:py-6 sm:pb-9" style={{ flex: 1, maxWidth: 1240, width: '100%', margin: '0 auto' }}>
          {children}
        </main>
      </div>

      {/* OpenWeather API Key Modal */}
      <AnimatePresence>
        {showKeyModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowKeyModal(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: isLight ? 'rgba(15, 23, 42, 0.3)' : 'rgba(2, 6, 23, 0.72)',
              backdropFilter: 'blur(8px)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="bento-card"
              style={{ maxWidth: 440, width: '100%', padding: '26px 24px', borderRadius: 22 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: isLight ? '#EFF6FF' : 'rgba(59,130,246,0.16)',
                      color: 'var(--accent)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <KeyRound size={17} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>OpenWeather API Key</h3>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      Air Pollution Current, 4-Day Forecast &amp; History
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowKeyModal(false)}
                  className="btn-secondary"
                  style={{ width: 30, height: 30, padding: 0, borderRadius: '50%' }}
                >
                  <X size={14} />
                </button>
              </div>

              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 14 }}>
                Paste your OpenWeather <code>appid</code> key to pull live readings from{' '}
                <code>api.openweathermap.org/data/2.5/air_pollution</code>. Without a key, PurePulse uses Open-Meteo live fallback automatically.
              </p>

              <form onSubmit={handleSaveOwmKey}>
                <input
                  type="text"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="Enter OpenWeather API key (appid)"
                  className="input-clean"
                  style={{ marginBottom: 12 }}
                />

                {keyStatus && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      fontSize: 12,
                      fontWeight: 600,
                      marginBottom: 12,
                      background: keyStatus.type === 'ok' ? '#ECFDF5' : '#FEF2F2',
                      color: keyStatus.type === 'ok' ? '#059669' : '#DC2626',
                      border: `1px solid ${keyStatus.type === 'ok' ? '#A7F3D0' : '#FECACA'}`,
                    }}
                  >
                    {keyStatus.msg}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="submit"
                    disabled={validatingKey}
                    className="btn-primary"
                    style={{ flex: 1, height: 40 }}
                  >
                    {validatingKey ? 'Verifying...' : 'Save & Verify Key'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AppShell;
