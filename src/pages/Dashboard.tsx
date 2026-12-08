import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { auth } from '../firebase/config';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import type { User } from 'firebase/auth';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  MapPin,
  RefreshCw,
  Check,
  Pause,
  Play,
  RotateCcw,
  Cpu,
  HeartPulse,
  Flame,
  Map as MapIcon,
  Newspaper,
  ArrowRight,
  SlidersHorizontal,
  Wind,
  Activity,
  Shield,
  Sparkles,
  Send,
} from 'lucide-react';
import {
  resolveLocationAndAQI,
  fetchAQIForCity,
  lookupCity,
  searchStations,
  getAQILevel,
  getPollutantLabel,
  getPollutantMax,
  generateHealthAlert,
  getGPSCoords,
  reverseGeocode,
  type AQIStation,
  type LocationResult,
} from '../services/LocationService';
import { getOWMScaleInfo } from '../services/OpenWeatherService';
import { generateHealthBriefing, askPurePulseAI } from '../services/GroqAIService';
import AppShell from '../components/AppShell';
import LiveAQIMap, { type MapStationPoint } from '../components/LiveAQIMap';
import ProfileDrawer from '../components/ProfileDrawer';
import LocationModal from '../components/LocationModal';
import { useTheme } from '../hooks/useTheme';

interface Profile {
  name: string;
  age: number;
  city: string;
  healthCondition: string;
  allergies: string;
  morningWalk: string;
  morningWalkTime: string;
  eveningWalk: string;
  eveningWalkTime: string;
  sensitiveToDust: string;
  travelFrequency: string;
  indoorAirPurifier: string;
  occupation: string;
}

interface DashboardProps {
  user: User;
  profile: Profile;
}

const ConcentricActivityRings: React.FC<{
  aqiPct: number;
  pm25Pct: number;
  cleanPct: number;
  aqiValue: number;
  aqiColor: string;
}> = ({ aqiPct, pm25Pct, cleanPct, aqiValue, aqiColor }) => {
  const rings = [
    { r: 54, pct: Math.max(8, Math.min(100, aqiPct)), color: '#F59E0B' },
    { r: 41, pct: Math.max(8, Math.min(100, pm25Pct)), color: '#19B5FE' },
    { r: 28, pct: Math.max(8, Math.min(100, cleanPct)), color: '#1E78FF' },
  ];

  return (
    <div style={{ position: 'relative', width: 136, height: 136, flexShrink: 0 }}>
      <svg width="136" height="136" viewBox="0 0 136 136">
        {rings.map((ring, idx) => {
          const circ = 2 * Math.PI * ring.r;
          const offset = circ - (ring.pct / 100) * circ;
          return (
            <g key={idx}>
              <circle cx="68" cy="68" r={ring.r} fill="none" stroke="var(--bg-muted)" strokeWidth="8.5" />
              <motion.circle
                cx="68"
                cy="68"
                r={ring.r}
                fill="none"
                stroke={ring.color}
                strokeWidth="8.5"
                strokeLinecap="round"
                strokeDasharray={circ}
                initial={{ strokeDashoffset: circ }}
                animate={{ strokeDashoffset: offset }}
                transition={{ duration: 1.0, delay: idx * 0.1, ease: 'easeOut' }}
                transform="rotate(-90 68 68)"
              />
            </g>
          );
        })}
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span className="tabular-nums" style={{ fontSize: 17, fontWeight: 800, color: aqiColor, lineHeight: 1 }}>
          {aqiValue}
        </span>
        <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-muted)', marginTop: 2 }}>
          AQI
        </span>
      </div>
    </div>
  );
};

const Dashboard: React.FC<DashboardProps> = ({ user, profile }) => {
  const navigate = useNavigate();
  const { isLight } = useTheme();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // ── AQI & Location state
  const [aqiData, setAqiData] = useState<AQIStation | null>(null);
  const [locationInfo, setLocationInfo] = useState<LocationResult | null>(null);
  const [aqiLoading, setAqiLoading] = useState(true);
  const [aqiError, setAqiError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // ── Location modal
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [isDetectingGPS, setIsDetectingGPS] = useState(false);

  // ── Header search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ name: string; aqi: string; uid: number }>>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // ── Live Exposure Timer
  const [currentTime, setCurrentTime] = useState(new Date());
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [timerActive, setTimerActive] = useState(true);

  useEffect(() => {
    const t = setInterval(() => {
      setCurrentTime(new Date());
      if (timerActive) setSessionSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [timerActive]);

  // ── Checklist & Tabs state
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({
    task1: false,
    task2: true,
    task3: false,
    task4: false,
  });
  const [pollutantTab, setPollutantTab] = useState<'all' | 'particulate' | 'gases'>('all');
  const [activityMode, setActivityMode] = useState<'live' | 'owm'>('live');
  const [forecastMode, setForecastMode] = useState<'daily' | 'hourly'>('daily');

  // ── Groq AI Health Advisor State
  const [aiBriefing, setAiBriefing] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiAsking, setAiAsking] = useState(false);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }
    const t = setTimeout(async () => {
      setIsSearching(true);
      const res = await searchStations(searchQuery);
      setSearchResults(res.slice(0, 8));
      setShowSearchResults(true);
      setIsSearching(false);
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const applyAQI = (aqi: AQIStation, loc: LocationResult) => {
    setAqiData(aqi);
    setLocationInfo(loc);
    setLastUpdated(new Date());
    setAqiError(null);
    if (loc.city) localStorage.setItem('pp_city', loc.city);
  };

  const initLocation = useCallback(async () => {
    setAqiLoading(true);
    setAqiError(null);
    const { location: loc, aqi, permissionDenied: denied } = await resolveLocationAndAQI();
    if (loc && aqi) {
      applyAQI(aqi, loc);
    } else if (denied) {
      setPermissionDenied(true);
      setShowLocationModal(true);
    } else {
      setShowLocationModal(true);
    }
    setAqiLoading(false);
  }, []);

  useEffect(() => {
    initLocation();
    const interval = setInterval(async () => {
      const city = localStorage.getItem('pp_city');
      if (city) {
        const fresh = await fetchAQIForCity(city);
        if (fresh) {
          setAqiData(fresh);
          setLastUpdated(new Date());
        }
      }
    }, 5 * 60 * 1000);

    const onKeyChanged = () => {
      const city = localStorage.getItem('pp_city');
      if (city) handleCitySelected(city);
      else initLocation();
    };
    window.addEventListener('pp_owm_key_changed', onKeyChanged);

    return () => {
      clearInterval(interval);
      window.removeEventListener('pp_owm_key_changed', onKeyChanged);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch Groq AI Briefing whenever AQI data updates
  const refreshAIBriefing = useCallback(async (station: AQIStation, locName: string) => {
    setAiLoading(true);
    setAiAnswer(null);
    const text = await generateHealthBriefing({
      city: locName,
      aqi: station.aqi,
      owmIndex: station.owmIndex,
      owmLabel: station.owmLabel,
      pm25: station.pm25,
      pm10: station.pm10,
      o3: station.o3,
      no2: station.no2,
      healthCondition: profile.healthCondition,
      allergies: profile.allergies,
      morningWalk: profile.morningWalk,
      age: profile.age,
    });
    setAiBriefing(text);
    setAiLoading(false);
  }, [profile]);

  useEffect(() => {
    if (aqiData) {
      refreshAIBriefing(aqiData, locationInfo?.city || aqiData.city);
    }
  }, [aqiData, locationInfo?.city, refreshAIBriefing]);

  const handleAskAI = async (promptText?: string) => {
    const q = (promptText ?? aiQuestion).trim();
    if (!q || !aqiData) return;
    setAiAsking(true);
    if (!promptText) setAiQuestion('');
    const reply = await askPurePulseAI(q, {
      city: locationInfo?.city || aqiData.city,
      aqi: aqiData.aqi,
      owmIndex: aqiData.owmIndex,
      owmLabel: aqiData.owmLabel,
      pm25: aqiData.pm25,
      pm10: aqiData.pm10,
      o3: aqiData.o3,
      no2: aqiData.no2,
      healthCondition: profile.healthCondition,
      allergies: profile.allergies,
      morningWalk: profile.morningWalk,
      age: profile.age,
    });
    setAiAnswer(reply);
    setAiAsking(false);
  };

  const handleDetectGPS = async () => {
    setIsDetectingGPS(true);
    try {
      const coords = await getGPSCoords();
      if (coords) {
        const geo = await reverseGeocode(coords.lat, coords.lon);
        if (geo) {
          const aqi = await fetchAQIForCity(geo.city);
          if (aqi) {
            applyAQI(aqi, {
              city: geo.city,
              displayCity: geo.displayCity,
              method: 'gps',
              lat: coords.lat,
              lon: coords.lon,
            });
            setShowLocationModal(false);
            setPermissionDenied(false);
          }
        }
      } else {
        setPermissionDenied(true);
      }
    } finally {
      setIsDetectingGPS(false);
    }
  };

  const handleCitySelected = async (cityName: string) => {
    setAqiLoading(true);
    setShowSearchResults(false);
    setSearchQuery('');
    setShowLocationModal(false);
    const { location: loc, aqi } = await lookupCity(cityName);
    if (aqi) {
      applyAQI(aqi, loc);
    } else {
      setAqiError(`Could not find AQI data for "${cityName}". Try another city.`);
    }
    setAqiLoading(false);
  };

  const handleRefresh = async () => {
    if (!locationInfo?.city) {
      initLocation();
      return;
    }
    setAqiLoading(true);
    const fresh = await fetchAQIForCity(locationInfo.city);
    if (fresh) {
      setAqiData(fresh);
      setLastUpdated(new Date());
    }
    setAqiLoading(false);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    navigate('/login');
  };

  const aqiLevel = aqiData ? getAQILevel(aqiData.aqi) : null;
  const owmScale = aqiData ? getOWMScaleInfo(aqiData.owmIndex) : null;
  const alert = aqiData ? generateHealthAlert(aqiData.aqi, profile) : null;
  const displayLoc = locationInfo?.displayCity || locationInfo?.city || 'Detecting...';

  const formatDuration = (secs: number) => {
    const h = String(Math.floor(secs / 3600)).padStart(2, '0');
    const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const pollutants = useMemo(() => {
    if (!aqiData) return [];
    const list = [
      { key: 'pm25', short: 'PM2.5', value: aqiData.pm25, color: '#EF4444', group: 'particulate', tagBg: '#FEF2F2', tagColor: '#DC2626' },
      { key: 'pm10', short: 'PM10', value: aqiData.pm10, color: '#F59E0B', group: 'particulate', tagBg: '#FEF3C7', tagColor: '#D97706' },
      { key: 'o3', short: 'O₃', value: aqiData.o3, color: '#19B5FE', group: 'gases', tagBg: '#E0F2FE', tagColor: '#0284C7' },
      { key: 'no2', short: 'NO₂', value: aqiData.no2, color: '#8B5CF6', group: 'gases', tagBg: '#F5F3FF', tagColor: '#7C3AED' },
      { key: 'so2', short: 'SO₂', value: aqiData.so2, color: '#EC4899', group: 'gases', tagBg: '#FDF2F8', tagColor: '#DB2777' },
      { key: 'co', short: 'CO', value: aqiData.co, color: '#6366F1', group: 'gases', tagBg: '#EEF2FF', tagColor: '#4F46E5' },
      { key: 'no', short: 'NO', value: aqiData.no, color: '#14B8A6', group: 'gases', tagBg: '#F0FDFA', tagColor: '#0D9488' },
      { key: 'nh3', short: 'NH₃', value: aqiData.nh3, color: '#84CC16', group: 'gases', tagBg: '#F7FEE7', tagColor: '#65A30D' },
    ];
    if (pollutantTab === 'all') return list.filter((p) => p.value !== null || ['pm25', 'pm10', 'o3', 'no2', 'so2', 'co'].includes(p.key));
    return list.filter((p) => p.group === pollutantTab && (p.value !== null || ['pm25', 'pm10', 'o3', 'no2', 'so2', 'co'].includes(p.key)));
  }, [aqiData, pollutantTab]);

  const checklistItems = useMemo(() => {
    const aqi = aqiData?.aqi || 50;
    return [
      {
        id: 'task1',
        text:
          aqi > 100
            ? `Delay outdoor ${profile.morningWalk === 'Yes' ? 'morning walk' : 'exercise'} until AQI drops`
            : `Safe outdoor window active in ${displayLoc}`,
      },
      {
        id: 'task2',
        text:
          profile.indoorAirPurifier === 'Yes'
            ? 'Keep indoor HEPA air purifier running on auto'
            : 'Ventilate indoors during clean afternoon hours',
      },
      {
        id: 'task3',
        text:
          aqi > 120 || profile.healthCondition !== 'None'
            ? `Carry N95 mask & ${profile.healthCondition !== 'None' ? profile.healthCondition + ' kit' : 'water'}`
            : 'Check 4-day hourly forecast before evening commute',
      },
      {
        id: 'task4',
        text: 'Review hyperlocal hotspot map before peak traffic',
      },
    ];
  }, [aqiData, profile, displayLoc]);

  const forecastBars = useMemo(() => {
    if (forecastMode === 'hourly' && aqiData?.hourlyForecast?.length) {
      const steps = aqiData.hourlyForecast.filter((_, i) => i % 6 === 0).slice(0, 7);
      return steps.map((pt) => ({
        label: new Date(pt.dt * 1000).toLocaleTimeString('en-IN', { hour: 'numeric', hour12: true }),
        value: pt.aqi,
      }));
    }
    const vals = aqiData?.forecast7d?.length ? aqiData.forecast7d : [aqiData?.aqi || 50];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const todayIdx = new Date().getDay();
    return vals.slice(0, 7).map((v, i) => ({
      label: i === 0 ? 'Today' : dayNames[(todayIdx + i) % 7],
      value: v,
    }));
  }, [aqiData, forecastMode]);

  const forecastMax = Math.max(...forecastBars.map((b) => b.value), 1);

  const mapCenter: [number, number] = useMemo(() => {
    const lat = aqiData?.lat ?? locationInfo?.lat ?? parseFloat(localStorage.getItem('pp_lat') || '12.2958');
    const lng = aqiData?.lon ?? locationInfo?.lon ?? parseFloat(localStorage.getItem('pp_lng') || '76.6450');
    return [lat, lng];
  }, [aqiData, locationInfo]);

  const mapStations: MapStationPoint[] = useMemo(() => {
    const [lat, lng] = mapCenter;
    const baseAqi = aqiData?.aqi ?? 50;
    return [
      {
        uid: 'central',
        name: aqiData?.stationName || `${displayLoc} Central`,
        lat,
        lng,
        aqi: baseAqi,
        owmIndex: aqiData?.owmIndex,
        owmLabel: aqiData?.owmLabel,
        pm25: aqiData?.pm25,
        pm10: aqiData?.pm10,
        no2: aqiData?.no2,
        o3: aqiData?.o3,
      },
      {
        uid: 'north',
        name: `${locationInfo?.city || displayLoc} North Zone`,
        lat: lat + 0.022,
        lng: lng + 0.014,
        aqi: Math.max(10, baseAqi + 6),
        owmIndex: aqiData?.owmIndex,
        owmLabel: aqiData?.owmLabel,
        pm25: aqiData?.pm25,
        pm10: aqiData?.pm10,
      },
      {
        uid: 'south',
        name: `${locationInfo?.city || displayLoc} South Zone`,
        lat: lat - 0.018,
        lng: lng - 0.016,
        aqi: Math.max(10, baseAqi - 4),
        owmIndex: aqiData?.owmIndex,
        owmLabel: aqiData?.owmLabel,
        pm25: aqiData?.pm25,
        pm10: aqiData?.pm10,
      },
    ];
  }, [mapCenter, aqiData, displayLoc, locationInfo?.city]);

  const aqiVal = aqiData?.aqi ?? 0;
  const pm25Val = aqiData?.pm25 ?? 0;
  const cleanScore = Math.max(5, Math.min(100, Math.round(100 - (aqiVal / 300) * 100)));

  const sourceLabel =
    aqiData?.source === 'openweather'
      ? 'OpenWeather Live'
      : aqiData?.source === 'open-meteo'
        ? 'Open-Meteo Live'
        : aqiData?.source === 'waqi'
          ? 'WAQI Station'
          : 'Connecting';

  const headerSearchNode = (
    <div ref={searchContainerRef} style={{ width: '100%', maxWidth: 360, position: 'relative' }}>
      <div style={{ position: 'relative' }}>
        <Search
          size={14}
          style={{
            position: 'absolute',
            left: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-muted)',
            pointerEvents: 'none',
          }}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => searchResults.length > 0 && setShowSearchResults(true)}
          placeholder="Search city or station..."
          className="input-clean"
          style={{
            height: 36,
            paddingLeft: 34,
            paddingRight: 30,
            fontSize: 12.5,
            borderRadius: 10,
            background: 'var(--bg-surface)',
          }}
        />
        {isSearching && (
          <div
            className="spinner"
            style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', width: 14, height: 14 }}
          />
        )}
      </div>

      {showSearchResults && searchResults.length > 0 && (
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
            zIndex: 100,
            maxHeight: 240,
            overflowY: 'auto',
          }}
        >
          {searchResults.map((res, i) => (
            <button
              key={`${res.uid}-${i}`}
              type="button"
              onClick={() => handleCitySelected(res.name)}
              style={{
                width: '100%',
                padding: '10px 14px',
                textAlign: 'left',
                background: 'transparent',
                border: 'none',
                borderBottom: i < searchResults.length - 1 ? '1px solid var(--border)' : 'none',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 12.5,
                fontWeight: 500,
                fontFamily: 'inherit',
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 8 }}>
                {res.name}
              </span>
              <span className="badge badge-cyan" style={{ fontSize: 10 }}>
                {res.aqi === 'OWM' || res.aqi === 'Live' ? res.aqi : `AQI ${res.aqi}`}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const headerActionsNode = (
    <>
      <button
        type="button"
        onClick={() => setShowLocationModal(true)}
        className="btn-secondary"
        style={{ height: 36, padding: '0 12px', fontSize: 12 }}
        title="Change Location"
      >
        <MapPin size={14} style={{ color: locationInfo?.method === 'gps' ? '#10B981' : 'var(--accent)' }} />
        <span className="hidden sm:inline">{locationInfo?.method === 'gps' ? 'GPS Active' : 'Location'}</span>
      </button>
      <button
        type="button"
        onClick={handleRefresh}
        className="btn-secondary"
        style={{ height: 36, width: 36, padding: 0 }}
        disabled={aqiLoading}
        title="Refresh AQI"
      >
        <RefreshCw size={14} style={{ animation: aqiLoading ? 'spin 1s linear infinite' : 'none' }} />
      </button>
    </>
  );

  return (
    <AppShell
      userName={profile.name}
      userLocation={displayLoc}
      onOpenProfile={() => setIsProfileOpen(true)}
      onOpenLocationModal={() => setShowLocationModal(true)}
      onSignOut={handleSignOut}
      onQuickCitySelect={handleCitySelected}
      headerCenter={headerSearchNode}
      headerRight={headerActionsNode}
    >
      {/* ── GREETING HEADER ─────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
          marginBottom: 22,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 'clamp(26px, 3vw, 34px)',
              fontWeight: 700,
              letterSpacing: '-0.03em',
              margin: '0 0 6px 0',
              color: 'var(--text-primary)',
            }}
          >
            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
              Good {currentTime.getHours() < 12 ? 'morning' : currentTime.getHours() < 18 ? 'afternoon' : 'evening'},{' '}
            </span>
            {profile.name.split(' ')[0]}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--text-secondary)',
              }}
            >
              <MapPin size={14} style={{ color: 'var(--accent)' }} />
              {aqiData ? aqiData.stationName : displayLoc}
            </span>
            <span className={`badge ${aqiData?.source === 'openweather' ? 'badge-green' : 'badge-cyan'}`}>
              {sourceLabel}
            </span>
            {owmScale && (
              <span className={`badge ${owmScale.badgeClass}`}>
                OWM Index {owmScale.index}/5 · {owmScale.label}
              </span>
            )}
            {lastUpdated && (
              <span className="live-pulse" style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 500 }}>
                {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowLocationModal(true)}
          className="btn-secondary"
          style={{ height: 38, padding: '0 14px', borderRadius: 11 }}
        >
          <span>{locationInfo?.method === 'gps' ? 'GPS Active' : 'Detect Location'}</span>
          <SlidersHorizontal size={14} style={{ color: 'var(--text-muted)' }} />
        </button>
      </motion.div>

      {/* ── HEALTH ALERT BANNER ─────────────────────────────────────────────── */}
      <AnimatePresence>
        {alert && aqiData && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="bento-card"
            style={{
              padding: '16px 20px',
              marginBottom: 20,
              borderRadius: 18,
              borderLeft: `4px solid ${alert.level.color}`,
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ flex: 1, minWidth: 240 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 13.5, fontWeight: 700, color: alert.level.color }}>{alert.level.label}</span>
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '2px 9px',
                    borderRadius: 999,
                    background: `${alert.level.color}18`,
                    color: alert.level.color,
                  }}
                >
                  AQI {aqiData.aqi}
                </span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>{alert.message}</p>
              {alert.recommendations.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  {alert.recommendations.map((rec, i) => (
                    <span key={i} className="tech-tag">
                      {rec}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate('/future-health-advisory')}
              className="btn-secondary"
              style={{ fontSize: 12, height: 34 }}
            >
              View Health Plan
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── BENTO ROW 1: CHECKLIST | EXPOSURE WATCH | ACTIVITY RINGS ───────── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.82fr_1.1fr] gap-4 mb-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="bento-card"
          style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column' }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              paddingBottom: 12,
              borderBottom: '2px solid var(--text-primary)',
              marginBottom: 8,
            }}
          >
            <span style={{ fontSize: 18 }}>✏️</span>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Daily air checklist</h2>
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {checklistItems.map((item, idx) => {
              const checked = !!checkedTasks[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCheckedTasks((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '11px 2px',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: idx < checklistItems.length - 1 ? '1px solid var(--border)' : 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontFamily: 'inherit',
                  }}
                >
                  <span
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 5,
                      border: checked ? 'none' : '1.5px solid var(--border-strong)',
                      background: checked ? 'var(--accent)' : 'transparent',
                      color: '#FFFFFF',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {checked && <Check size={12} strokeWidth={3} />}
                  </span>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 500,
                      color: checked ? 'var(--text-muted)' : 'var(--text-primary)',
                      textDecoration: checked ? 'line-through' : 'none',
                      lineHeight: 1.4,
                    }}
                  >
                    {item.text}
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="bento-card"
          style={{
            padding: '20px 22px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>Exposure watch</span>
            <span className="badge badge-cyan" style={{ fontSize: 10.5 }}>
              {aqiData ? aqiData.dominentPollutant.toUpperCase() : 'LIVE'}
            </span>
          </div>

          <div style={{ textAlign: 'center', padding: '14px 0' }}>
            <div
              className="tabular-nums"
              style={{
                fontSize: 38,
                fontWeight: 700,
                letterSpacing: '-0.03em',
                color: 'var(--text-primary)',
                lineHeight: 1.1,
              }}
            >
              {formatDuration(sessionSeconds)}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4, fontWeight: 500 }}>
              Active ambient monitoring session
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 14 }}>
              <button
                type="button"
                onClick={() => setTimerActive((v) => !v)}
                title={timerActive ? 'Pause timer' : 'Resume timer'}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-muted)',
                  color: 'var(--text-primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                {timerActive ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSessionSeconds(0);
                  handleRefresh();
                }}
                title="Reset & Refresh AQI"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  border: 'none',
                  background: '#F97316',
                  color: '#FFFFFF',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 6px 14px rgba(249, 115, 22, 0.35)',
                }}
              >
                <RotateCcw size={15} />
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 8,
              borderTop: '1px solid var(--border)',
              paddingTop: 12,
              textAlign: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 600 }}>Temp</div>
              <div className="tabular-nums" style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                {aqiData?.temperature !== null && aqiData?.temperature !== undefined ? `${aqiData.temperature}°C` : '—'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 600 }}>Humidity</div>
              <div className="tabular-nums" style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                {aqiData?.humidity !== null && aqiData?.humidity !== undefined ? `${aqiData.humidity}%` : '—'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 600 }}>Pressure</div>
              <div className="tabular-nums" style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                {aqiData?.pressure !== null && aqiData?.pressure !== undefined ? `${aqiData.pressure}` : '—'}
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="bento-card"
          style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>Air Activity</span>
            <div style={{ display: 'flex', gap: 12, fontSize: 12, fontWeight: 600 }}>
              <button
                type="button"
                onClick={() => setActivityMode('live')}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '2px 0',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  color: activityMode === 'live' ? 'var(--text-primary)' : 'var(--text-muted)',
                  borderBottom: activityMode === 'live' ? '2px solid var(--accent)' : '2px solid transparent',
                }}
              >
                us aqi
              </button>
              <button
                type="button"
                onClick={() => setActivityMode('owm')}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '2px 0',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  color: activityMode === 'owm' ? 'var(--text-primary)' : 'var(--text-muted)',
                  borderBottom: activityMode === 'owm' ? '2px solid var(--accent)' : '2px solid transparent',
                }}
              >
                owm 1–5
              </button>
            </div>
          </div>

          {aqiLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 144 }}>
              <div className="spinner" style={{ width: 28, height: 28 }} />
            </div>
          ) : aqiError ? (
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <div style={{ fontSize: 13, color: '#EF4444', marginBottom: 10 }}>{aqiError}</div>
              <button type="button" onClick={handleRefresh} className="btn-secondary">Retry</button>
            </div>
          ) : (
            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                    <span style={{ width: 3, height: 12, borderRadius: 2, background: '#F59E0B' }} />
                    <span>{activityMode === 'owm' ? 'OWM Index' : 'US AQI'}</span>
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginTop: 1 }}>
                    {activityMode === 'owm' ? aqiData?.owmIndex ?? 1 : aqiVal}
                    <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 500 }}>
                      {activityMode === 'owm' ? ` / 5 (${owmScale?.label})` : ' / 500'}
                    </span>
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                    <span style={{ width: 3, height: 12, borderRadius: 2, background: '#19B5FE' }} />
                    <span>PM2.5</span>
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginTop: 1 }}>
                    {pm25Val}
                    <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}> μg/m³</span>
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                    <span style={{ width: 3, height: 12, borderRadius: 2, background: '#1E78FF' }} />
                    <span>Clean air score</span>
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginTop: 1 }}>
                    {cleanScore}
                    <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 500 }}>%</span>
                  </div>
                </div>
              </div>

              <ConcentricActivityRings
                aqiPct={activityMode === 'owm' ? ((aqiData?.owmIndex ?? 1) / 5) * 100 : Math.min(100, (aqiVal / 300) * 100)}
                pm25Pct={Math.min(100, (pm25Val / 75) * 100)}
                cleanPct={cleanScore}
                aqiValue={activityMode === 'owm' ? (aqiData?.owmIndex ?? 1) : aqiVal}
                aqiColor={activityMode === 'owm' ? (owmScale?.color || '#10B981') : (aqiLevel?.color || '#10B981')}
              />
            </div>
          )}
        </motion.div>
      </div>

      {/* ── BENTO ROW 2: GROQ AI ASSISTANT | LIVE HYPERLOCAL MAP ────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] gap-4 mb-4">
        {/* Groq AI Health Advisor */}
        <div className="bento-card" style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 9,
                    background: isLight ? '#EFF6FF' : 'rgba(59,130,246,0.16)',
                    color: 'var(--accent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Sparkles size={15} />
                </div>
                <div>
                  <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: 0 }}>PurePulse AI Briefing</h3>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Powered by Groq LLM</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => aqiData && refreshAIBriefing(aqiData, locationInfo?.city || aqiData.city)}
                disabled={aiLoading || !aqiData}
                className="btn-secondary"
                style={{ height: 30, padding: '0 10px', fontSize: 11.5 }}
              >
                {aiLoading ? 'Thinking...' : 'Refresh AI'}
              </button>
            </div>

            <div
              style={{
                background: 'var(--bg-hover)',
                border: '1px solid var(--border)',
                borderRadius: 14,
                padding: '13px 15px',
                minHeight: 108,
                fontSize: 12.8,
                lineHeight: 1.6,
                color: 'var(--text-primary)',
                whiteSpace: 'pre-line',
                marginBottom: 12,
              }}
            >
              {aiLoading ? 'Generating personalized guidance...' : aiBriefing || 'Waiting for live sensor reading...'}
            </div>

            {aiAnswer && (
              <div
                style={{
                  background: isLight ? '#EFF6FF' : 'rgba(59,130,246,0.12)',
                  border: `1px solid ${isLight ? '#DBEAFE' : 'rgba(59,130,246,0.28)'}`,
                  borderRadius: 12,
                  padding: '11px 14px',
                  fontSize: 12.5,
                  color: 'var(--text-primary)',
                  lineHeight: 1.55,
                  marginBottom: 12,
                }}
              >
                {aiAnswer}
              </div>
            )}
          </div>

          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
              {['Safe for outdoor run?', 'Best time for a walk?', 'Mask needed today?'].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleAskAI(q)}
                  disabled={aiAsking || !aqiData}
                  className="tech-tag"
                  style={{ cursor: 'pointer' }}
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskAI();
              }}
              style={{ display: 'flex', gap: 8 }}
            >
              <input
                type="text"
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
                placeholder="Ask PurePulse AI about air or health..."
                className="input-clean"
                style={{ height: 38, fontSize: 12.5 }}
              />
              <button
                type="submit"
                disabled={aiAsking || !aiQuestion.trim() || !aqiData}
                className="btn-primary"
                style={{ height: 38, padding: '0 14px', flexShrink: 0 }}
              >
                <Send size={14} />
              </button>
            </form>
          </div>
        </div>

        {/* Embedded Live Station Map */}
        <div className="bento-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: 0 }}>Live Hyperlocal AQI Map</h3>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                Centered on {locationInfo?.city || displayLoc} ({mapCenter[0].toFixed(3)}, {mapCenter[1].toFixed(3)})
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/air-quality?city=${encodeURIComponent(locationInfo?.city || displayLoc)}`)}
              className="btn-secondary"
              style={{ height: 32, padding: '0 12px', fontSize: 12 }}
            >
              <span>Full GIS Map</span>
              <ArrowRight size={13} />
            </button>
          </div>

          <LiveAQIMap center={mapCenter} zoom={12} height={272} stations={mapStations} />
        </div>
      </div>

      {/* ── BENTO ROW 3: ALL 8 POLLUTANTS | 4-DAY HOURLY & DAILY FORECAST ──── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-4 mb-6">
        <div className="bento-card" style={{ padding: '20px 22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Pollutant concentrations (μg/m³)</h3>
              <div style={{ display: 'flex', gap: 16, marginTop: 10, borderBottom: '1px solid var(--border)' }}>
                {(
                  [
                    { key: 'all', label: 'All Components' },
                    { key: 'particulate', label: 'Particulate' },
                    { key: 'gases', label: 'Gases' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setPollutantTab(t.key)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: '0 0 8px 0',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      color: pollutantTab === t.key ? 'var(--text-primary)' : 'var(--text-muted)',
                      borderBottom: pollutantTab === t.key ? '2px solid var(--accent)' : '2px solid transparent',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <span className="badge badge-blue">{sourceLabel}</span>
          </div>

          {aqiLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} style={{ height: 42, borderRadius: 12, background: 'var(--bg-muted)' }} />
              ))}
            </div>
          ) : pollutants.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {pollutants.map((p) => {
                const max = getPollutantMax(p.key);
                const pct = p.value !== null ? Math.min(100, Math.round((p.value / max) * 100)) : 0;
                return (
                  <div
                    key={p.key}
                    className="grid grid-cols-[1fr_76px_52px] sm:grid-cols-[1fr_130px_72px] items-center gap-2.5 sm:gap-3"
                    style={{
                      padding: '9px 12px',
                      borderRadius: 12,
                      background: 'var(--bg-hover)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: 7,
                          fontSize: 10.5,
                          fontWeight: 700,
                          background: isLight ? p.tagBg : `${p.color}22`,
                          color: isLight ? p.tagColor : p.color,
                          flexShrink: 0,
                        }}
                      >
                        {p.short}
                      </span>
                      <span
                        style={{
                          fontSize: 12.5,
                          fontWeight: 600,
                          color: 'var(--text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {getPollutantLabel(p.key)}
                      </span>
                    </div>

                    <div className="progress-bar" style={{ height: 6 }}>
                      <motion.div
                        className="progress-fill"
                        style={{ background: p.color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                      />
                    </div>

                    <span
                      className="tabular-nums"
                      style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', textAlign: 'right' }}
                    >
                      {p.value !== null ? `${p.value}` : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>
              No pollutant readings available
            </div>
          )}
        </div>

        <div className="bento-card" style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Air Pollution Forecast</h3>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                {forecastMode === 'hourly' ? '6-hour step progression' : 'Multi-day AQI trajectory'}
              </p>
            </div>
            <div
              style={{
                display: 'inline-flex',
                padding: 3,
                borderRadius: 9,
                background: 'var(--bg-muted)',
                border: '1px solid var(--border)',
              }}
            >
              {(['daily', 'hourly'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setForecastMode(m)}
                  style={{
                    padding: '4px 9px',
                    borderRadius: 7,
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 11.5,
                    fontWeight: 600,
                    fontFamily: 'inherit',
                    textTransform: 'capitalize',
                    background: forecastMode === m ? 'var(--bg-surface)' : 'transparent',
                    color: forecastMode === m ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: 10,
              height: 170,
              padding: '14px 12px 10px',
              borderRadius: 16,
              background: 'var(--bg-hover)',
              border: '1px solid var(--border)',
            }}
          >
            {forecastBars.map((bar, i) => {
              const barH = Math.max(22, Math.round((bar.value / forecastMax) * 102));
              const isHigh = bar.value > 100;
              return (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    height: '100%',
                    gap: 6,
                  }}
                >
                  <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>
                    {bar.value || '—'}
                  </span>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: barH }}
                    transition={{ duration: 0.7, delay: i * 0.05, ease: 'easeOut' }}
                    style={{
                      width: '100%',
                      maxWidth: 32,
                      borderRadius: '8px 8px 4px 4px',
                      background: isHigh
                        ? 'linear-gradient(180deg, #FB923C 0%, #F59E0B 100%)'
                        : 'linear-gradient(180deg, #56CCF2 0%, #19B5FE 100%)',
                    }}
                  />
                  <span style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── PROFILE SNAPSHOT STRIP ──────────────────────────────────────────── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
          gap: 12,
          marginBottom: 24,
        }}
      >
        {[
          {
            label: 'Location',
            value: displayLoc,
            sub: locationInfo?.method === 'gps' ? 'GPS active' : 'Live feed',
            icon: <MapPin size={16} />,
            color: '#1E78FF',
            bg: isLight ? '#EFF6FF' : 'rgba(59,130,246,0.16)',
          },
          {
            label: 'Health Profile',
            value: profile.healthCondition || 'Healthy',
            sub: `Age ${profile.age || '—'}`,
            icon: <Shield size={16} />,
            color: '#10B981',
            bg: isLight ? '#ECFDF5' : 'rgba(16,185,129,0.16)',
          },
          {
            label: 'Outdoor Routine',
            value: profile.morningWalk === 'Yes' ? 'Morning Walk' : 'Indoor Focus',
            sub: profile.morningWalkTime || 'Flexible schedule',
            icon: <Activity size={16} />,
            color: '#F59E0B',
            bg: isLight ? '#FEF3C7' : 'rgba(245,158,11,0.16)',
          },
          {
            label: 'Dust Sensitivity',
            value: profile.sensitiveToDust || 'No',
            sub: profile.allergies && profile.allergies !== 'None' ? profile.allergies : 'No listed allergies',
            icon: <Wind size={16} />,
            color: '#8B5CF6',
            bg: isLight ? '#F5F3FF' : 'rgba(139,92,246,0.16)',
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bento-card"
            style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, borderRadius: 16 }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 11,
                background: stat.bg,
                color: stat.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {stat.icon}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)' }}>{stat.label}</div>
              <div
                style={{
                  fontSize: 14.5,
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {stat.value}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{stat.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── AI INTELLIGENCE HUB BENTO CARDS ─────────────────────────────────── */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            AI Intelligence &amp; Monitoring Modules
          </h3>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>5 connected workspaces</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', gap: 14 }}>
          {[
            {
              title: 'ML Intelligence',
              desc: '24-hr neural AQI forecasting with real historical trends & station risk.',
              badge: 'AI Powered',
              badgeCls: 'badge-cyan',
              color: '#0284C7',
              bg: isLight ? '#E0F2FE' : 'rgba(14,165,233,0.16)',
              icon: <Cpu size={20} />,
              path: '/intelligence',
            },
            {
              title: 'AI Health Advisory',
              desc: 'Long-term exposure risk analysis and AQLI projections for your profile.',
              badge: 'Health AI',
              badgeCls: 'badge-green',
              color: '#059669',
              bg: isLight ? '#ECFDF5' : 'rgba(16,185,129,0.16)',
              icon: <HeartPulse size={20} />,
              path: '/future-health-advisory',
            },
            {
              title: 'Hotspot Detection',
              desc: 'Identify hyperlocal pollution hotspots, smoke toxicity & sensor grids.',
              badge: 'Live Data',
              badgeCls: 'badge-orange',
              color: '#EA580C',
              bg: isLight ? '#FFF7ED' : 'rgba(249,115,22,0.16)',
              icon: <Flame size={20} />,
              path: '/hotspot-detection',
            },
            {
              title: `${displayLoc} AQI Map`,
              desc: 'Interactive GIS map with monitoring stations and live pollutant zones.',
              badge: 'GIS Map',
              badgeCls: 'badge-purple',
              color: '#7C3AED',
              bg: isLight ? '#F5F3FF' : 'rgba(139,92,246,0.16)',
              icon: <MapIcon size={20} />,
              path: `/air-quality?city=${encodeURIComponent(locationInfo?.city || displayLoc)}`,
            },
            {
              title: 'Air Quality News',
              desc: 'Latest environmental research, WHO alerts & pulmonologist video guides.',
              badge: 'RSS Live',
              badgeCls: 'badge-yellow',
              color: '#CA8A04',
              bg: isLight ? '#FEFCE8' : 'rgba(234,179,8,0.16)',
              icon: <Newspaper size={20} />,
              path: '/air-quality-news',
            },
          ].map((card) => (
            <motion.div
              key={card.title}
              className="feature-card"
              onClick={() => navigate(card.path)}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.99 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    background: card.bg,
                    color: card.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {card.icon}
                </div>
                <span className={`badge ${card.badgeCls}`}>{card.badge}</span>
              </div>
              <h4 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                {card.title}
              </h4>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '0 0 14px 0', lineHeight: 1.5 }}>
                {card.desc}
              </p>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700, color: card.color }}>
                <span>Open workspace</span>
                <ArrowRight size={14} />
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <ProfileDrawer isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} user={user} profile={profile} />
      <LocationModal
        isOpen={showLocationModal}
        permissionDenied={permissionDenied}
        onLocationSelected={handleCitySelected}
        onRequestGPS={handleDetectGPS}
        isDetecting={isDetectingGPS}
      />
    </AppShell>
  );
};

export default Dashboard;
