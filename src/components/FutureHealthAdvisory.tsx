// Future Health Advisory - Long-term AQI Health Impact Analysis (Live OpenWeather / Open-Meteo APIs)
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, ShieldCheck, Activity, HeartPulse, Sparkles } from 'lucide-react';
import AppShell from './AppShell';
import { useTheme } from '../hooks/useTheme';
import { fetchAQIForCity, fetchHistoricalAQIByCoords } from '../services/LocationService';
import { getOWMScaleInfo } from '../services/OpenWeatherService';
import { generateLongTermAdvisoryAI } from '../services/GroqAIService';

interface HealthRiskFactors {
  pollutant: string;
  longTermEffect: string;
  latencyPeriod: string;
  riskLevel: 'low' | 'moderate' | 'high' | 'severe';
}

interface PersonalizedRisk {
  exposureDuration: number;
  averageAQI: number;
  pm25: number;
  owmIndex: number;
  owmLabel: string;
  lifeExpectancyReduction: number;
  diseaseRiskIncrease: number;
  recommendedActions: string[];
  source: string;
}

interface ForecastScenario {
  name: string;
  year: number;
  predictedAQI: number;
  healthImpact: string;
  color: string;
}

interface ExposureTimeline {
  totalDays: number;
  unhealthyDays: number;
  severeDays: number;
  cleanDays: number;
}

const FutureHealthAdvisory: React.FC = () => {
  const navigate = useNavigate();
  const { isLight } = useTheme();

  const [isLoading, setIsLoading] = useState(true);
  const [selectedCity, setSelectedCity] = useState(() => localStorage.getItem('pp_city') || 'Mysuru');
  const [selectedTimeRange, setSelectedTimeRange] = useState('10y');
  const [personalizedRisk, setPersonalizedRisk] = useState<PersonalizedRisk | null>(null);
  const [forecastScenarios, setForecastScenarios] = useState<ForecastScenario[]>([]);
  const [exposureTimeline, setExposureTimeline] = useState<ExposureTimeline | null>(null);
  const [aiSummary, setAiSummary] = useState<string>('');

  const cities = ['Mysuru', 'Bangalore', 'Delhi', 'Mumbai', 'Chennai', 'Kolkata', 'Hyderabad', 'Pune', 'Jaipur'];
  const timeRanges = [
    { value: '5y', label: '5 Yrs' },
    { value: '10y', label: '10 Yrs' },
    { value: '15y', label: '15 Yrs' },
    { value: '20y', label: '20 Yrs' },
  ];

  const healthRiskFactors: HealthRiskFactors[] = [
    {
      pollutant: 'PM2.5',
      longTermEffect: 'Increased risk of cardiovascular disease, reduced lung capacity, chronic bronchitis',
      latencyPeriod: '5–10+ years',
      riskLevel: 'severe',
    },
    {
      pollutant: 'PM10',
      longTermEffect: 'Upper respiratory tract irritation and bronchial tissue inflammation',
      latencyPeriod: '3–7 years',
      riskLevel: 'high',
    },
    {
      pollutant: 'NO₂, SO₂',
      longTermEffect: 'Asthma exacerbation, increased airway responsiveness & allergy triggers',
      latencyPeriod: '2–5 years',
      riskLevel: 'moderate',
    },
    {
      pollutant: 'O₃ (Ozone)',
      longTermEffect: 'Deep lung tissue oxidative damage, premature cellular pulmonary aging',
      latencyPeriod: '5+ years',
      riskLevel: 'high',
    },
  ];

  const computeFromLiveAPI = useCallback(async (city: string, timeRange: string) => {
    setIsLoading(true);
    const years = parseInt(timeRange, 10);

    try {
      const liveStation = await fetchAQIForCity(city);
      let avgAQI = liveStation?.aqi ?? 50;
      let avgPM25 = liveStation?.pm25 ?? Math.round(avgAQI * 0.5);

      if (liveStation?.lat && liveStation?.lon) {
        const hist = await fetchHistoricalAQIByCoords(liveStation.lat, liveStation.lon, 24 * 7);
        if (hist.length > 0) {
          avgAQI = Math.round(hist.reduce((s, p) => s + p.aqi, 0) / hist.length);
          avgPM25 = Math.round((hist.reduce((s, p) => s + p.pm25, 0) / hist.length) * 10) / 10;
        }
      }

      // University of Chicago AQLI: ~0.098 years per μg/m³ PM2.5 above WHO 5 μg/m³ guideline
      const excessPM25 = Math.max(0, avgPM25 - 5);
      const lifeExpectancyReduction = Math.round(excessPM25 * 0.098 * 10) / 10;
      const diseaseRiskIncrease = Math.min(300, Math.round(excessPM25 * 1.8));
      const owmInfo = getOWMScaleInfo(liveStation?.owmIndex ?? 1);

      setPersonalizedRisk({
        exposureDuration: years,
        averageAQI: avgAQI,
        pm25: avgPM25,
        owmIndex: owmInfo.index,
        owmLabel: owmInfo.label,
        lifeExpectancyReduction,
        diseaseRiskIncrease,
        recommendedActions: [
          'Install high-efficiency HEPA air purifiers in sleeping quarters',
          'Wear N95/FFP2 masks during peak traffic and morning inversion hours',
          'Schedule annual pulmonary function tests (Spirometry)',
          'Optimize outdoor workouts according to real-time hourly AQI forecasts',
        ],
        source: liveStation?.source === 'openweather' ? 'OpenWeather Live + History' : 'Open-Meteo Live + History',
      });

      setForecastScenarios([
        {
          name: 'Business as Usual',
          year: 2035,
          predictedAQI: Math.round(avgAQI * 1.25),
          healthImpact: '+18% increase in chronic respiratory illness',
          color: '#F59E0B',
        },
        {
          name: 'EV & Clean Energy Policy',
          year: 2035,
          predictedAQI: Math.max(20, Math.round(avgAQI * 0.65)),
          healthImpact: '35% reduction in cardiovascular health risk',
          color: '#10B981',
        },
        {
          name: 'Severe Climate Trajectory',
          year: 2035,
          predictedAQI: Math.round(avgAQI * 1.5),
          healthImpact: 'Significant increase in pulmonary hospitalizations',
          color: '#EF4444',
        },
      ]);

      const totalDays = years * 365;
      const unhealthyRatio = avgAQI > 150 ? 0.65 : avgAQI > 100 ? 0.45 : avgAQI > 60 ? 0.25 : 0.08;

      setExposureTimeline({
        totalDays,
        unhealthyDays: Math.round(totalDays * unhealthyRatio),
        severeDays: Math.round(totalDays * (unhealthyRatio * 0.3)),
        cleanDays: Math.round(totalDays * (1 - unhealthyRatio)),
      });

      generateLongTermAdvisoryAI({
        city,
        avgAQI,
        pm25: avgPM25,
        years,
        lifeImpactYears: lifeExpectancyReduction,
      }).then(setAiSummary);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const handleLoc = (e: Event) => {
      const detail = (e as CustomEvent<{ city?: string }>).detail;
      const city = detail?.city || localStorage.getItem('pp_city');
      if (city) setSelectedCity(city);
    };
    window.addEventListener('pp_location_changed', handleLoc);
    return () => window.removeEventListener('pp_location_changed', handleLoc);
  }, []);

  useEffect(() => {
    computeFromLiveAPI(selectedCity, selectedTimeRange);
    const onKeyChanged = () => computeFromLiveAPI(selectedCity, selectedTimeRange);
    window.addEventListener('pp_owm_key_changed', onKeyChanged);
    return () => window.removeEventListener('pp_owm_key_changed', onKeyChanged);
  }, [selectedCity, selectedTimeRange, computeFromLiveAPI]);

  const handleCitySelect = (city: string) => {
    setSelectedCity(city);
    localStorage.setItem('pp_city', city);
    window.dispatchEvent(new CustomEvent('pp_location_changed', { detail: { city } }));
  };

  const getRiskBadgeClass = (level: string) => {
    switch (level) {
      case 'severe': return 'badge-red';
      case 'high': return 'badge-orange';
      case 'moderate': return 'badge-yellow';
      default: return 'badge-green';
    }
  };

  if (isLoading) {
    return (
      <AppShell onQuickCitySelect={handleCitySelect}>
        <div className="bento-card" style={{ padding: '64px 24px', textAlign: 'center', marginTop: 20 }}>
          <div className="spinner" style={{ width: 38, height: 38, margin: '0 auto 14px' }} />
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
            Computing Long-Term Health Risks...
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
            Analyzing live + 7-day historical exposure data for {selectedCity}
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell onQuickCitySelect={handleCitySelect}>
      {/* Header Card */}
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
                <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Future Health Advisory</h1>
                <span className="badge badge-green">
                  <HeartPulse size={11} />
                  <span>{personalizedRisk?.source || 'Epidemiological Model'}</span>
                </span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '3px 0 0' }}>
                Real-time AQLI projections based on live PM2.5 ({personalizedRisk?.pm25} μg/m³) in {selectedCity}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <select
              value={selectedCity}
              onChange={(e) => handleCitySelect(e.target.value)}
              className="input-clean"
              style={{ width: 'auto', height: 38, padding: '0 12px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
            >
              {(cities.includes(selectedCity) ? cities : [selectedCity, ...cities]).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <div
              style={{
                display: 'inline-flex',
                padding: 3,
                borderRadius: 11,
                background: 'var(--bg-muted)',
                border: '1px solid var(--border)',
              }}
            >
              {timeRanges.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setSelectedTimeRange(r.value)}
                  style={{
                    padding: '6px 11px',
                    borderRadius: 8,
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 600,
                    fontFamily: 'inherit',
                    background: selectedTimeRange === r.value ? 'var(--bg-surface)' : 'transparent',
                    color: selectedTimeRange === r.value ? 'var(--text-primary)' : 'var(--text-muted)',
                    boxShadow: selectedTimeRange === r.value ? '0 1px 3px rgba(15,23,42,0.08)' : 'none',
                  }}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 14,
          marginBottom: 20,
        }}
      >
        <div className="bento-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 6 }}>
            7-Day Avg Exposure AQI
          </div>
          <div
            className="tabular-nums"
            style={{
              fontSize: 34,
              fontWeight: 800,
              color: (personalizedRisk?.averageAQI || 0) <= 50 ? '#10B981' : (personalizedRisk?.averageAQI || 0) <= 100 ? '#F59E0B' : '#EF4444',
              lineHeight: 1,
            }}
          >
            {personalizedRisk?.averageAQI}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
            OWM {personalizedRisk?.owmIndex}/5 ({personalizedRisk?.owmLabel}) · {selectedCity}
          </div>
        </div>

        <div className="bento-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 6 }}>
            Unhealthy Exposure Days ({selectedTimeRange})
          </div>
          <div className="tabular-nums" style={{ fontSize: 34, fontWeight: 800, color: '#F97316', lineHeight: 1 }}>
            {exposureTimeline?.unhealthyDays.toLocaleString()}
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}> days</span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
            Projected days with AQI &gt; 100
          </div>
        </div>

        <div className="bento-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 6 }}>
            Est. Life Expectancy Impact
          </div>
          <div
            className="tabular-nums"
            style={{
              fontSize: 30,
              fontWeight: 800,
              color: (personalizedRisk?.lifeExpectancyReduction || 0) > 2 ? '#EF4444' : '#10B981',
              lineHeight: 1.1,
            }}
          >
            {personalizedRisk?.lifeExpectancyReduction === 0 ? 'Minimal' : `-${personalizedRisk?.lifeExpectancyReduction} Yrs`}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
            University of Chicago AQLI Model
          </div>
        </div>

        <div className="bento-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 6 }}>
            Cardiovascular Risk Shift
          </div>
          <div
            className="tabular-nums"
            style={{
              fontSize: 34,
              fontWeight: 800,
              color: (personalizedRisk?.diseaseRiskIncrease || 0) > 50 ? '#EF4444' : '#10B981',
              lineHeight: 1,
            }}
          >
            +{personalizedRisk?.diseaseRiskIncrease}%
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
            Relative risk over WHO baseline
          </div>
        </div>
      </div>

      {/* Groq AI Epidemiological Summary */}
      {aiSummary && (
        <div
          className="bento-card"
          style={{
            padding: '16px 20px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
            borderLeft: '4px solid #10B981',
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: isLight ? '#ECFDF5' : 'rgba(16,185,129,0.16)',
              color: '#10B981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Sparkles size={16} />
          </div>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 3 }}>
              Groq AI Preventive Health Synthesis
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{aiSummary}</div>
          </div>
        </div>
      )}

      {/* Long-Term Biological Effects Table */}
      <div className="bento-card" style={{ padding: '22px 24px', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Activity size={17} style={{ color: 'var(--accent)' }} />
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Long-Term Biological Health Effects</h2>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '10px 12px', fontWeight: 600 }}>Pollutant</th>
                <th style={{ padding: '10px 12px', fontWeight: 600 }}>Long-Term Health Effect</th>
                <th style={{ padding: '10px 12px', fontWeight: 600 }}>Latency Period</th>
                <th style={{ padding: '10px 12px', fontWeight: 600 }}>Severity</th>
              </tr>
            </thead>
            <tbody>
              {healthRiskFactors.map((factor, idx) => (
                <tr
                  key={idx}
                  style={{
                    borderBottom: idx < healthRiskFactors.length - 1 ? '1px solid var(--border)' : 'none',
                  }}
                >
                  <td style={{ padding: '13px 12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {factor.pollutant}
                  </td>
                  <td style={{ padding: '13px 12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {factor.longTermEffect}
                  </td>
                  <td style={{ padding: '13px 12px', color: 'var(--text-muted)', fontWeight: 500 }}>
                    {factor.latencyPeriod}
                  </td>
                  <td style={{ padding: '13px 12px' }}>
                    <span className={`badge ${getRiskBadgeClass(factor.riskLevel)}`} style={{ textTransform: 'uppercase', fontSize: 10 }}>
                      {factor.riskLevel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Scenarios & Recommendations */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 16 }}>
        <div className="bento-card" style={{ padding: '22px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Sparkles size={16} style={{ color: '#F59E0B' }} />
            <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: 0 }}>2035 Climate &amp; Health Scenarios</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {forecastScenarios.map((s) => {
              const pct = Math.min(100, Math.round((s.predictedAQI / 300) * 100));
              return (
                <div
                  key={s.name}
                  style={{
                    background: 'var(--bg-hover)',
                    border: '1px solid var(--border)',
                    borderRadius: 14,
                    padding: '14px 16px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>{s.name}</span>
                    <span className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 800, color: s.color }}>
                      Est. AQI {s.predictedAQI}
                    </span>
                  </div>
                  <div className="progress-bar" style={{ height: 6, marginBottom: 8 }}>
                    <div className="progress-fill" style={{ width: `${pct}%`, background: s.color }} />
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.healthImpact}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bento-card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <ShieldCheck size={17} style={{ color: '#10B981' }} />
              <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: 0 }}>Personal Medical Recommendations</h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {personalizedRisk?.recommendedActions.map((action, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    background: 'var(--bg-hover)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: '12px 14px',
                  }}
                >
                  <span
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 5,
                      background: 'var(--accent)',
                      color: '#FFFFFF',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: 1,
                    }}
                  >
                    <Check size={12} strokeWidth={3} />
                  </span>
                  <span style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.5, fontWeight: 500 }}>
                    {action}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              marginTop: 16,
              padding: '13px 15px',
              background: isLight ? '#EFF6FF' : 'rgba(59,130,246,0.12)',
              border: `1px solid ${isLight ? '#DBEAFE' : 'rgba(59,130,246,0.28)'}`,
              borderRadius: 12,
            }}
          >
            <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 700, marginBottom: 2 }}>
              WHO Guideline Reference
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Long-term exposure to PM2.5 above 5 μg/m³ annual mean significantly increases cardiovascular and pulmonary mortality.
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default FutureHealthAdvisory;
