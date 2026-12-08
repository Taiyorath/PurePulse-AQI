import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Search, RefreshCw, MapPin, Check, X, Wind } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AppShell from './AppShell';
import LiveAQIMap from './LiveAQIMap';
import HealthAvatar3D from './HealthAvatar3D';
import SmokeToxicityCard from './SmokeToxicityCard';
import { useTheme } from '../hooks/useTheme';
import { fetchAQIByCoords, geocodeCity, KNOWN_CITIES } from '../services/LocationService';
import { getOWMScaleInfo } from '../services/OpenWeatherService';

interface Station {
  uid: number;
  name: string;
  lat: number;
  lng: number;
  city: string;
  aqi: number;
  owmIndex: number;
  owmLabel: string;
  pm25: number;
  pm10: number;
  no2: number;
  o3: number;
  so2: number;
  co: number;
  timestamp: Date;
  source: string;
}

const STATIC_STATIONS: Record<string, Array<{ uid: number; name: string; lat: number; lng: number }>> = {
  Mysuru: [
    { uid: 101, name: 'Jayanagar, Mysuru', lat: 12.2958, lng: 76.645 },
    { uid: 102, name: 'Hebbal Industrial Area', lat: 12.35, lng: 76.61 },
    { uid: 103, name: 'Gokulam', lat: 12.321, lng: 76.628 },
    { uid: 104, name: 'VV Puram', lat: 12.315, lng: 76.639 },
    { uid: 105, name: 'Kuvempunagar', lat: 12.285, lng: 76.62 },
  ],
  Bangalore: [
    { uid: 9, name: 'BTM Layout', lat: 12.9165, lng: 77.6101 },
    { uid: 10, name: 'Silk Board', lat: 12.9176, lng: 77.6224 },
    { uid: 11, name: 'Hebbal', lat: 13.0358, lng: 77.597 },
    { uid: 12, name: 'Peenya Industrial Area', lat: 13.0285, lng: 77.5197 },
  ],
  Delhi: [
    { uid: 1, name: 'Anand Vihar', lat: 28.6469, lng: 77.3169 },
    { uid: 2, name: 'Punjabi Bagh', lat: 28.669, lng: 77.1314 },
    { uid: 3, name: 'Connaught Place', lat: 28.6315, lng: 77.2167 },
  ],
  Mumbai: [
    { uid: 20, name: 'Bandra', lat: 19.0596, lng: 72.8295 },
    { uid: 21, name: 'Andheri', lat: 19.1136, lng: 72.8697 },
    { uid: 22, name: 'Colaba', lat: 18.9067, lng: 72.8147 },
  ],
};

interface HealthRiskSectionProps {
  avgAQI: number;
  selectedCity: string;
}

const HealthRiskSection: React.FC<HealthRiskSectionProps> = ({ avgAQI, selectedCity }) => {
  const [activeTab, setActiveTab] = useState<'asthma' | 'heart' | 'allergies' | 'sinus' | 'coldflu' | 'copd'>('asthma');

  const getRiskLevel = (aqi: number) => {
    if (aqi <= 50) return { level: 'Low', badgeCls: 'badge-green' };
    if (aqi <= 100) return { level: 'Mild', badgeCls: 'badge-yellow' };
    if (aqi <= 150) return { level: 'Moderate', badgeCls: 'badge-orange' };
    if (aqi <= 200) return { level: 'High', badgeCls: 'badge-red' };
    if (aqi <= 300) return { level: 'Very High', badgeCls: 'badge-purple' };
    return { level: 'Severe', badgeCls: 'badge-red' };
  };

  const risk = getRiskLevel(avgAQI);

  const healthConditions = {
    asthma: {
      title: 'Asthma',
      icon: '🫁',
      symptoms:
        avgAQI <= 50
          ? 'Minimal symptoms. Safe for outdoor activities and exercise.'
          : avgAQI <= 100
          ? 'Mild symptoms including occasional wheezing or slight shortness of breath.'
          : avgAQI <= 150
          ? 'Moderate symptoms including frequent wheezing, noticeable shortness of breath, chest tightness, and persistent cough.'
          : 'Severe symptoms including intense wheezing, shortness of breath, and significant chest tightness.',
      dos: [
        avgAQI > 100 ? 'Limit outdoor activities when AQI is poor.' : 'Enjoy outdoor activities safely.',
        'Clean indoor air with an air purifier to reduce exposure.',
        avgAQI > 100 ? 'Keep rescue inhaler readily accessible.' : 'Take prescribed medications as directed.',
        'Soothe the respiratory tract with warm hydration.',
      ],
      donts: [
        avgAQI > 100 ? 'Exercise outdoors without a mask.' : 'Skip your regular medications.',
        'Stay in smoky areas with strong fumes.',
        avgAQI > 150 ? 'Engage in physical exertion outdoors.' : 'Ignore worsening symptoms.',
      ],
    },
    heart: {
      title: 'Heart Issues',
      icon: '❤️',
      symptoms:
        avgAQI <= 50
          ? 'Minimal risk. Normal cardiovascular function expected.'
          : avgAQI <= 100
          ? 'Slight increase in heart rate or mild fatigue during physical activity.'
          : avgAQI <= 150
          ? 'Moderate symptoms including irregular heartbeat, chest discomfort, and increased fatigue.'
          : 'Severe cardiovascular stress, palpitations, and elevated fatigue.',
      dos: [
        'Monitor blood pressure and heart rate regularly.',
        avgAQI > 100 ? 'Stay indoors during peak pollution hours.' : 'Maintain regular exercise routine.',
        'Take prescribed heart medications as directed.',
        'Stay hydrated and maintain a balanced diet.',
      ],
      donts: [
        avgAQI > 100 ? 'Engage in strenuous outdoor exercise.' : 'Skip medication doses.',
        'Ignore chest pain or irregular heartbeat.',
        'Consume excessive caffeine or stimulants.',
        avgAQI > 150 ? 'Travel during high pollution periods.' : 'Overexert yourself.',
      ],
    },
    allergies: {
      title: 'Allergies',
      icon: '🤧',
      symptoms:
        avgAQI <= 50
          ? 'Minimal allergic reactions. Environment is generally safe.'
          : avgAQI <= 100
          ? 'Mild symptoms including occasional sneezing, runny nose, and itchy eyes.'
          : avgAQI <= 150
          ? 'Moderate symptoms including frequent sneezing, nasal congestion, and watery eyes.'
          : 'Severe allergic reactions including intense sneezing, congestion, and breathing irritation.',
      dos: [
        'Keep windows closed to prevent outdoor allergens from entering.',
        'Use air purifiers with HEPA filters.',
        avgAQI > 100 ? 'Wear masks when going outdoors.' : 'Take antihistamines as needed.',
        'Wash hands and face after being outdoors.',
      ],
      donts: [
        avgAQI > 100 ? 'Hang clothes outside to dry.' : 'Ignore persistent symptoms.',
        'Touch your face with unwashed hands.',
        'Keep pets outdoors for extended periods.',
        avgAQI > 150 ? 'Exercise outdoors during high pollen times.' : 'Use harsh cleaning sprays indoors.',
      ],
    },
    sinus: {
      title: 'Sinus',
      icon: '👃',
      symptoms:
        avgAQI <= 50
          ? 'Minimal sinus irritation. Normal nasal function.'
          : avgAQI <= 100
          ? 'Mild sinus pressure and occasional nasal congestion.'
          : avgAQI <= 150
          ? 'Moderate sinus pressure, facial pain, and nasal inflammation.'
          : 'Severe sinus congestion, headaches, and irritation.',
      dos: [
        'Use saline nasal rinses to clear sinuses.',
        'Stay well-hydrated to thin mucus.',
        'Apply warm compresses to affected areas.',
        avgAQI > 100 ? 'Use air purifiers indoors.' : 'Maintain balanced indoor humidity.',
      ],
      donts: [
        avgAQI > 100 ? 'Expose yourself to outdoor pollution.' : 'Ignore persistent pain.',
        'Smoke or expose yourself to secondhand smoke.',
        'Use medicated sprays beyond recommended duration.',
      ],
    },
    coldflu: {
      title: 'Cold/Flu',
      icon: '🤒',
      symptoms:
        avgAQI <= 50
          ? 'Normal immune response. Low risk of respiratory irritation.'
          : avgAQI <= 100
          ? 'Slightly increased susceptibility to cough and throat irritation.'
          : avgAQI <= 150
          ? 'Moderate persistent cough, fatigue, and prolonged recovery time.'
          : 'Severe throat irritation, cough, and elevated infection risk.',
      dos: [
        'Get adequate rest and sleep.',
        'Stay hydrated with water and warm fluids.',
        'Wash hands frequently.',
        avgAQI > 100 ? 'Stay indoors and avoid traffic-heavy zones.' : 'Support recovery with balanced nutrition.',
      ],
      donts: [
        avgAQI > 100 ? 'Spend prolonged time in crowded polluted areas.' : 'Ignore fever or severe symptoms.',
        'Overexert yourself when feeling unwell.',
        'Ignore persistent symptoms beyond a week.',
      ],
    },
    copd: {
      title: 'Chronic (COPD)',
      icon: '🫁',
      symptoms:
        avgAQI <= 50
          ? 'Stable condition. Breathing should be manageable.'
          : avgAQI <= 100
          ? 'Mild exacerbation with increased shortness of breath and cough.'
          : avgAQI <= 150
          ? 'Moderate exacerbation including breathing difficulty and chest tightness.'
          : 'Severe COPD exacerbation risk; stay in filtered indoor environments.',
      dos: [
        'Use prescribed inhalers and medications regularly.',
        avgAQI > 100 ? 'Stay indoors with air purification.' : 'Follow your COPD action plan.',
        'Practice controlled breathing exercises.',
        'Seek immediate medical help if symptoms worsen.',
      ],
      donts: [
        avgAQI > 100 ? 'Go outdoors during high pollution.' : 'Skip any medications.',
        'Smoke or remain near exhaust fumes.',
        'Engage in strenuous activities without rest.',
      ],
    },
  };

  const currentCondition = healthConditions[activeTab];

  return (
    <div className="bento-card" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
        <div>
          <h2 style={{ fontSize: 19, fontWeight: 700, margin: 0 }}>Prevent Health Problems: Understand Your Risks</h2>
          <p style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 600, margin: '3px 0 0' }}>{selectedCity}</p>
        </div>
        <span className={`badge ${risk.badgeCls}`}>
          {risk.level} Risk · AQI {avgAQI}
        </span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        {(
          [
            { key: 'asthma', label: 'Asthma', icon: '🫁' },
            { key: 'heart', label: 'Heart Issues', icon: '❤️' },
            { key: 'allergies', label: 'Allergies', icon: '🤧' },
            { key: 'sinus', label: 'Sinus', icon: '👃' },
            { key: 'coldflu', label: 'Cold/Flu', icon: '🤒' },
            { key: 'copd', label: 'Chronic (COPD)', icon: '🫁' },
          ] as const
        ).map((t) => {
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              style={{
                padding: '8px 14px',
                borderRadius: 999,
                fontWeight: 600,
                fontSize: 12.5,
                cursor: 'pointer',
                fontFamily: 'inherit',
                background: active ? 'var(--accent)' : 'var(--bg-muted)',
                color: active ? '#FFFFFF' : 'var(--text-secondary)',
                border: active ? '1px solid var(--accent)' : '1px solid var(--border)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.15s ease',
              }}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[270px_1fr] gap-[18px]">
        <HealthAvatar3D
          condition={activeTab}
          avgAQI={avgAQI}
          riskLevel={risk.level}
          badgeCls={risk.badgeCls}
          conditionTitle={currentCondition.title}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>{currentCondition.icon}</span>
              <span>{currentCondition.title} Health Advisory</span>
            </h3>
            <div
              style={{
                background: 'var(--bg-hover)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '13px 15px',
                color: 'var(--text-secondary)',
                fontSize: 13,
                lineHeight: 1.6,
              }}
            >
              {currentCondition.symptoms}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <div
              style={{
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                borderRadius: 14,
                padding: '14px 16px',
              }}
            >
              <h4 style={{ fontWeight: 700, color: '#059669', fontSize: 13.5, marginBottom: 10 }}>Recommended Do&apos;s</h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 7 }}>
                {currentCondition.dos.map((item, idx) => (
                  <li key={idx} style={{ fontSize: 12.5, color: 'var(--text-primary)', display: 'flex', gap: 7, lineHeight: 1.45 }}>
                    <Check size={14} style={{ color: '#10B981', flexShrink: 0, marginTop: 2 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              style={{
                background: 'rgba(239, 68, 68, 0.07)',
                border: '1px solid rgba(239, 68, 68, 0.22)',
                borderRadius: 14,
                padding: '14px 16px',
              }}
            >
              <h4 style={{ fontWeight: 700, color: '#DC2626', fontSize: 13.5, marginBottom: 10 }}>Avoid (Don&apos;ts)</h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 7 }}>
                {currentCondition.donts.map((item, idx) => (
                  <li key={idx} style={{ fontSize: 12.5, color: 'var(--text-primary)', display: 'flex', gap: 7, lineHeight: 1.45 }}>
                    <X size={14} style={{ color: '#EF4444', flexShrink: 0, marginTop: 2 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const AirQualityHotspotDetection: React.FC = () => {
  const navigate = useNavigate();
  const { isLight } = useTheme();

  const [selectedCity, setSelectedCity] = useState<string>(() => localStorage.getItem('pp_city') || 'Mysuru');
  const [cityCenter, setCityCenter] = useState<[number, number]>(() => {
    const lat = localStorage.getItem('pp_lat');
    const lng = localStorage.getItem('pp_lng');
    if (lat && lng) return [parseFloat(lat), parseFloat(lng)];
    const saved = (localStorage.getItem('pp_city') || 'Mysuru').toLowerCase();
    const known = KNOWN_CITIES[saved];
    return known ? [known.lat, known.lon] : [12.2958, 76.645];
  });

  const [cityList, setCityList] = useState<string[]>(['Mysuru', 'Bangalore', 'Delhi', 'Mumbai', 'Chennai', 'Hyderabad', 'Kolkata', 'Pune']);
  const [searchQuery, setSearchQuery] = useState<string>(() => localStorage.getItem('pp_city') || 'Mysuru');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  useEffect(() => {
    const handleLocationChange = (e: Event) => {
      const detail = (e as CustomEvent<{ city?: string; lat?: number; lon?: number }>).detail;
      const city = detail?.city || localStorage.getItem('pp_city') || 'Mysuru';
      const known = KNOWN_CITIES[city.toLowerCase()];
      const lat = detail?.lat ?? known?.lat ?? parseFloat(localStorage.getItem('pp_lat') || '12.2958');
      const lng = detail?.lon ?? known?.lon ?? parseFloat(localStorage.getItem('pp_lng') || '76.6450');

      setSelectedCity(city);
      setSearchQuery(city);
      setCityCenter([lat, lng]);
      setCityList((prev) => (prev.includes(city) ? prev : [city, ...prev]));
    };

    window.addEventListener('pp_location_changed', handleLocationChange);
    return () => window.removeEventListener('pp_location_changed', handleLocationChange);
  }, []);

  const fetchAirQualityData = useCallback(async () => {
    setLoading(true);
    const refreshTime = new Date();
    const [centerLat, centerLng] = cityCenter;

    const keyMatch = Object.keys(STATIC_STATIONS).find((k) => k.toLowerCase() === selectedCity.toLowerCase());
    const targetCoords = keyMatch
      ? STATIC_STATIONS[keyMatch]
      : [
          { uid: 201, name: `${selectedCity} Central`, lat: centerLat, lng: centerLng },
          { uid: 202, name: `${selectedCity} North`, lat: centerLat + 0.025, lng: centerLng + 0.015 },
          { uid: 203, name: `${selectedCity} South`, lat: centerLat - 0.02, lng: centerLng - 0.015 },
          { uid: 204, name: `${selectedCity} East`, lat: centerLat + 0.01, lng: centerLng + 0.03 },
        ];

    try {
      const results = await Promise.all(
        targetCoords.map(async (st) => {
          const data = await fetchAQIByCoords(st.lat, st.lng, st.name);
          if (data) {
            return {
              uid: st.uid,
              name: st.name,
              lat: st.lat,
              lng: st.lng,
              city: selectedCity,
              aqi: data.aqi,
              owmIndex: data.owmIndex,
              owmLabel: data.owmLabel,
              pm25: data.pm25 ?? 0,
              pm10: data.pm10 ?? 0,
              no2: data.no2 ?? 0,
              o3: data.o3 ?? 0,
              so2: data.so2 ?? 0,
              co: data.co ?? 0,
              timestamp: refreshTime,
              source: data.source || 'live',
            };
          }
          return {
            uid: st.uid,
            name: st.name,
            lat: st.lat,
            lng: st.lng,
            city: selectedCity,
            aqi: 50,
            owmIndex: 1,
            owmLabel: 'Good',
            pm25: 12,
            pm10: 20,
            no2: 10,
            o3: 30,
            so2: 5,
            co: 200,
            timestamp: refreshTime,
            source: 'fallback',
          };
        })
      );
      setStations(results);
      setLastUpdate(refreshTime);
    } catch (error) {
      console.error('Error fetching air quality data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedCity, cityCenter]);

  useEffect(() => {
    fetchAirQualityData();
    const onKeyChanged = () => fetchAirQualityData();
    window.addEventListener('pp_owm_key_changed', onKeyChanged);
    return () => window.removeEventListener('pp_owm_key_changed', onKeyChanged);
  }, [fetchAirQualityData]);

  const handleCitySelect = async (cityName: string) => {
    setSelectedCity(cityName);
    setSearchQuery(cityName);
    setCityList((prev) => (prev.includes(cityName) ? prev : [cityName, ...prev]));

    const geo = await geocodeCity(cityName);
    if (geo) {
      setCityCenter([geo.lat, geo.lon]);
      localStorage.setItem('pp_city', geo.city);
      localStorage.setItem('pp_city_display', geo.displayCity);
      localStorage.setItem('pp_lat', geo.lat.toString());
      localStorage.setItem('pp_lng', geo.lon.toString());
      window.dispatchEvent(
        new CustomEvent('pp_location_changed', { detail: { city: geo.city, lat: geo.lat, lon: geo.lon } })
      );
    }
  };

  const avgAQI = stations.length > 0 ? Math.round(stations.reduce((sum, s) => sum + s.aqi, 0) / stations.length) : 45;
  const avgPM25 = stations.length > 0 ? Math.round(stations.reduce((sum, s) => sum + s.pm25, 0) / stations.length) : 25;
  const avgPM10 = stations.length > 0 ? Math.round(stations.reduce((sum, s) => sum + s.pm10, 0) / stations.length) : 35;
  const avgOwmIdx = stations.length > 0 ? Math.round(stations.reduce((sum, s) => sum + s.owmIndex, 0) / stations.length) : 1;
  const owmInfo = getOWMScaleInfo(avgOwmIdx);

  const cigarettesDaily = Math.max(0.1, Math.round((avgPM25 / 22) * 10) / 10);
  const cigarettesWeekly = Math.max(0.7, Math.round(cigarettesDaily * 7 * 10) / 10);
  const cigarettesMonthly = Math.max(3, Math.round(cigarettesDaily * 30));

  const getAQILevel = (aqi: number): string => {
    if (aqi <= 50) return 'Good';
    if (aqi <= 100) return 'Moderate';
    if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
    if (aqi <= 200) return 'Unhealthy';
    if (aqi <= 300) return 'Hazardous';
    return 'Emergency';
  };

  const getAQIColor = (aqi: number): string => {
    if (aqi <= 50) return '#10B981';
    if (aqi <= 100) return '#F59E0B';
    if (aqi <= 150) return '#F97316';
    if (aqi <= 200) return '#EF4444';
    if (aqi <= 300) return '#8B5CF6';
    return '#DC2626';
  };

  const aqiColor = getAQIColor(avgAQI);
  const aqiPct = Math.min(1, avgAQI / 300);

  return (
    <AppShell
      onQuickCitySelect={handleCitySelect}
      headerRight={
        <button
          type="button"
          onClick={fetchAirQualityData}
          disabled={loading}
          className="btn-primary"
          style={{ height: 36, padding: '0 14px', fontSize: 12.5 }}
        >
          <RefreshCw size={13} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          <span className="hidden sm:inline">{loading ? 'Refreshing...' : 'Refresh Live'}</span>
        </button>
      }
    >
      {/* Header Search Card */}
      <div className="bento-card" style={{ padding: '20px 24px', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="btn-secondary"
              style={{ width: 38, height: 38, padding: 0 }}
              title="Back to Dashboard"
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Air Quality Monitor &amp; GIS Hotspots</h1>
                <span className={`badge ${owmInfo.badgeClass}`}>
                  OWM {owmInfo.index}/5 · {owmInfo.label}
                </span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                Real-time station grid &amp; smoke toxicity analysis for {selectedCity}
              </p>
            </div>
          </div>

          <div className="w-full sm:w-auto sm:min-w-[260px] flex-1 sm:max-w-[380px]" style={{ position: 'relative' }}>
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
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(e.target.value.length >= 2);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  handleCitySelect(searchQuery.trim());
                  setShowSuggestions(false);
                }
              }}
              placeholder="Search any city/location..."
              className="input-clean"
              style={{ height: 38, paddingLeft: 34, fontSize: 13 }}
            />

            {showSuggestions && (
              <div
                className="bento-card"
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: 6,
                  borderRadius: 14,
                  overflow: 'hidden',
                  zIndex: 100,
                  boxShadow: 'var(--shadow-float)',
                }}
              >
                {cityList
                  .filter((c) => c.toLowerCase().includes(searchQuery.toLowerCase()))
                  .slice(0, 6)
                  .map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setSearchQuery(c);
                        handleCitySelect(c);
                        setShowSuggestions(false);
                      }}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        fontSize: 13,
                        color: 'var(--text-primary)',
                        fontWeight: 600,
                        cursor: 'pointer',
                        background: 'transparent',
                        border: 'none',
                        borderBottom: '1px solid var(--border)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        textAlign: 'left',
                        fontFamily: 'inherit',
                      }}
                    >
                      <MapPin size={13} style={{ color: 'var(--accent)' }} />
                      <span>{c}</span>
                    </button>
                  ))}
                {searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      handleCitySelect(searchQuery.trim());
                      setShowSuggestions(false);
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      fontSize: 12.5,
                      color: 'var(--accent)',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: isLight ? '#EFF6FF' : 'rgba(59,130,246,0.14)',
                      border: 'none',
                      textAlign: 'left',
                      fontFamily: 'inherit',
                    }}
                  >
                    Search global location &ldquo;{searchQuery}&rdquo; →
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Smoke Toxicity + City Ring Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-4 mb-5">
        <SmokeToxicityCard
          selectedCity={selectedCity}
          avgAQI={avgAQI}
          avgPM25={avgPM25}
          cigarettesDaily={cigarettesDaily}
          cigarettesWeekly={cigarettesWeekly}
          cigarettesMonthly={cigarettesMonthly}
        />

        <div className="bento-card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: 15, fontWeight: 700 }}>{selectedCity} Summary</span>
            <span className="live-pulse" style={{ fontSize: 11, fontWeight: 600, color: '#10B981' }}>
              {stations.length} stations
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '10px 0' }}>
            <div style={{ position: 'relative', width: 132, height: 132 }}>
              <svg width="132" height="132" viewBox="0 0 132 132">
                <circle cx="66" cy="66" r="54" fill="none" stroke="var(--bg-muted)" strokeWidth="12" />
                <circle
                  cx="66"
                  cy="66"
                  r="54"
                  fill="none"
                  stroke={aqiColor}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 54}
                  strokeDashoffset={2 * Math.PI * 54 * (1 - aqiPct)}
                  transform="rotate(-90 66 66)"
                />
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
                <span className="tabular-nums" style={{ fontSize: 34, fontWeight: 800, color: aqiColor, lineHeight: 1 }}>
                  {avgAQI}
                </span>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginTop: 2 }}>AVG AQI</span>
              </div>
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: aqiColor, marginTop: 10 }}>{getAQILevel(avgAQI)}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
              Updated {lastUpdate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            <div style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 12, padding: '10px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 600 }}>PM2.5 AVG</div>
              <div className="tabular-nums" style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>
                {avgPM25} <span style={{ fontSize: 10.5, fontWeight: 500, color: 'var(--text-muted)' }}>μg/m³</span>
              </div>
            </div>
            <div style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 12, padding: '10px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 600 }}>PM10 AVG</div>
              <div className="tabular-nums" style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>
                {avgPM10} <span style={{ fontSize: 10.5, fontWeight: 500, color: 'var(--text-muted)' }}>μg/m³</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Map Container */}
      <div className="bento-card" style={{ padding: '16px', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, padding: '0 4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 700 }}>
            <Wind size={16} style={{ color: 'var(--accent)' }} />
            <span>Real-Time GIS Monitoring Grid — {selectedCity}</span>
          </div>
          <span className="badge badge-blue">Interactive Map</span>
        </div>

        <LiveAQIMap center={cityCenter} zoom={12} height={440} stations={stations} />
      </div>

      <HealthRiskSection avgAQI={avgAQI} selectedCity={selectedCity} />
    </AppShell>
  );
};

export default AirQualityHotspotDetection;
