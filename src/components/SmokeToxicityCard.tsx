import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Wind, Car, Shield, Home, Flame, Check } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

interface SmokeToxicityCardProps {
  selectedCity: string;
  avgAQI: number;
  avgPM25: number;
  cigarettesDaily: number;
  cigarettesWeekly: number;
  cigarettesMonthly: number;
}

export const SmokeToxicityCard: React.FC<SmokeToxicityCardProps> = ({
  selectedCity,
  avgAQI,
  avgPM25,
  cigarettesDaily,
  cigarettesWeekly,
  cigarettesMonthly,
}) => {
  const { isLight } = useTheme();
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [activeShields, setActiveShields] = useState<Record<string, boolean>>({
    purifier: false,
    car: false,
    mask: false,
    indoor: false,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({ x: -ny * 7, y: nx * 9 });
  };

  const toggleShield = (id: string) => {
    setActiveShields((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Calculate interactive exposure reduction when protection actions are toggled on
  const reductionFactor =
    (activeShields.purifier ? 0.35 : 0) +
    (activeShields.car ? 0.15 : 0) +
    (activeShields.mask ? 0.45 : 0) +
    (activeShields.indoor ? 0.25 : 0);
  const clampedReduction = Math.min(0.92, reductionFactor);
  const effectiveDaily = Math.max(0.05, Math.round(cigarettesDaily * (1 - clampedReduction) * 10) / 10);
  const yearlyPacks = Math.max(1, Math.round((effectiveDaily * 365) / 20));

  const filledSticks = Math.min(10, Math.max(1, Math.round(effectiveDaily * 2)));

  const protections = [
    {
      id: 'purifier',
      name: 'HEPA Purifier',
      status: avgAQI > 100 ? 'Must Turn On' : 'Recommended',
      impact: '-35% indoor',
      badgeCls: 'badge-cyan',
      color: '#0284C7',
      bg: isLight ? '#E0F2FE' : 'rgba(14,165,233,0.16)',
      icon: <Wind size={18} />,
    },
    {
      id: 'car',
      name: 'Car Cabin Filter',
      status: avgAQI > 100 ? 'Must Use' : 'Helpful',
      impact: '-15% transit',
      badgeCls: 'badge-yellow',
      color: '#D97706',
      bg: isLight ? '#FEF3C7' : 'rgba(245,158,11,0.16)',
      icon: <Car size={18} />,
    },
    {
      id: 'mask',
      name: 'N95 Respirator',
      status: avgAQI > 150 ? 'Must Wear' : avgAQI > 100 ? 'Recommended' : 'Optional',
      impact: '-45% inhaled',
      badgeCls: 'badge-red',
      color: '#DC2626',
      bg: isLight ? '#FEF2F2' : 'rgba(239,68,68,0.16)',
      icon: <Shield size={18} />,
    },
    {
      id: 'indoor',
      name: 'Stay Indoors',
      status: avgAQI > 150 ? 'Advised' : 'Optional',
      impact: '-25% peak',
      badgeCls: 'badge-purple',
      color: '#7C3AED',
      bg: isLight ? '#F5F3FF' : 'rgba(139,92,246,0.16)',
      icon: <Home size={18} />,
    },
  ];

  return (
    <div className="bento-card p-4 sm:p-6" style={{ overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: isLight ? '#FEF2F2' : 'rgba(239,68,68,0.16)',
              color: '#EF4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Flame size={17} />
          </div>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>
              Smoke Toxicity Equivalent in <span style={{ color: 'var(--accent)' }}>{selectedCity}</span>
            </h2>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              22 μg/m³ PM2.5 = 1 cigarette · Live PM2.5 is {avgPM25} μg/m³
            </div>
          </div>
        </div>
        <span className="badge badge-orange">Berkeley Earth Model</span>
      </div>

      {/* Main 3D Stage Card */}
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        style={{
          background: isLight
            ? 'linear-gradient(135deg, #F8FAFC 0%, #F1F5F9 100%)'
            : 'linear-gradient(135deg, #1A202E 0%, #121722 100%)',
          border: '1px solid var(--border)',
          borderRadius: 18,
          padding: '20px 18px',
          marginBottom: 14,
          perspective: 900,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.15fr_0.95fr] gap-5 items-center">
          {/* LEFT: Big Tabular Metric + Visual Stick Meter */}
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <motion.span
                key={effectiveDaily}
                initial={{ scale: 0.9, opacity: 0.5 }}
                animate={{ scale: 1, opacity: 1 }}
                className="tabular-nums"
                style={{
                  fontSize: 44,
                  fontWeight: 800,
                  color: clampedReduction > 0 ? '#10B981' : '#EF4444',
                  lineHeight: 1,
                }}
              >
                {effectiveDaily}
              </motion.span>
              {clampedReduction > 0 && (
                <span
                  className="tabular-nums"
                  style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-muted)', textDecoration: 'line-through' }}
                >
                  {cigarettesDaily}
                </span>
              )}
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginTop: 4 }}>
              {clampedReduction > 0 ? 'Protected Eq. / Day' : 'Cigarettes / Day'}
            </div>

            {/* 10-Stick Micro Pack Gauge */}
            <div style={{ display: 'flex', gap: 4, marginTop: 12, marginBottom: 6 }}>
              {Array.from({ length: 10 }).map((_, idx) => {
                const active = idx < filledSticks;
                return (
                  <div
                    key={idx}
                    style={{
                      flex: 1,
                      height: 16,
                      borderRadius: 3,
                      background: active
                        ? idx === filledSticks - 1
                          ? 'linear-gradient(180deg, #F97316, #EF4444)'
                          : isLight
                          ? '#FCA5A5'
                          : 'rgba(239,68,68,0.55)'
                        : 'var(--bg-muted)',
                      border: '1px solid var(--border)',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    {active && (
                      <div style={{ height: 4, width: '100%', background: '#F59E0B', position: 'absolute', bottom: 0 }} />
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>
              {clampedReduction > 0
                ? `${Math.round(clampedReduction * 100)}% exposure reduction active`
                : 'Toggle shields below to simulate reduction'}
            </div>
          </div>

          {/* CENTER: Realistic 3D Cigarette + Volumetric Smoke Plume */}
          <motion.div
            animate={{ rotateX: tilt.x, rotateY: tilt.y }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              height: 156,
              transformStyle: 'preserve-3d',
            }}
          >
            <svg viewBox="0 0 260 165" style={{ width: '100%', maxWidth: 250, height: 156, overflow: 'visible' }}>
              <defs>
                {/* Smoke Blur */}
                <filter id="smokeBlur" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="4.5" />
                </filter>
                <filter id="emberGlow" x="-80%" y="-80%" width="260%" height="260%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                {/* 3D Cylindrical Paper Shaft */}
                <linearGradient id="paperCyl" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#E2E8F0" />
                  <stop offset="28%" stopColor="#FFFFFF" />
                  <stop offset="68%" stopColor="#F8FAFC" />
                  <stop offset="100%" stopColor="#CBD5E1" />
                </linearGradient>

                {/* 3D Cork Filter Gradient */}
                <linearGradient id="corkCyl" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#C26D1F" />
                  <stop offset="30%" stopColor="#F59E0B" />
                  <stop offset="70%" stopColor="#D97706" />
                  <stop offset="100%" stopColor="#92400E" />
                </linearGradient>

                {/* Gold Band */}
                <linearGradient id="goldRing" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#B45309" />
                  <stop offset="45%" stopColor="#FDE047" />
                  <stop offset="100%" stopColor="#92400E" />
                </linearGradient>

                {/* Ash Cap */}
                <linearGradient id="ashCap" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#94A3B8" />
                  <stop offset="50%" stopColor="#475569" />
                  <stop offset="100%" stopColor="#1E293B" />
                </linearGradient>

                {/* Glowing Ember Core */}
                <radialGradient id="emberCore" cx="40%" cy="50%" r="60%">
                  <stop offset="0%" stopColor="#FEF08A" />
                  <stop offset="45%" stopColor="#F97316" />
                  <stop offset="100%" stopColor="#DC2626" />
                </radialGradient>

                {/* Smoke Ribbon Gradient */}
                <linearGradient id="smokeGrad" x1="0%" y1="100%" x2="0%" y2="0%">
                  <stop offset="0%" stopColor={isLight ? '#64748B' : '#94A3B8'} stopOpacity="0.65" />
                  <stop offset="55%" stopColor={isLight ? '#94A3B8' : '#CBD5E1'} stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Volumetric Smoke Plume Ribbons */}
              <g filter="url(#smokeBlur)" opacity={clampedReduction > 0.6 ? 0.35 : 0.9}>
                <motion.path
                  d="M 52 106 C 42 84, 72 70, 56 46 C 44 26, 74 14, 62 -4"
                  fill="none"
                  stroke="url(#smokeGrad)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  animate={{
                    d: [
                      'M 52 106 C 42 84, 72 70, 56 46 C 44 26, 74 14, 62 -4',
                      'M 52 106 C 64 82, 38 66, 60 44 C 76 26, 46 12, 58 -6',
                      'M 52 106 C 42 84, 72 70, 56 46 C 44 26, 74 14, 62 -4',
                    ],
                  }}
                  transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.path
                  d="M 54 106 C 66 86, 46 68, 68 48 C 82 32, 58 14, 74 -2"
                  fill="none"
                  stroke="url(#smokeGrad)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  animate={{
                    d: [
                      'M 54 106 C 66 86, 46 68, 68 48 C 82 32, 58 14, 74 -2',
                      'M 54 106 C 46 84, 70 64, 52 42 C 42 28, 70 14, 64 -4',
                      'M 54 106 C 66 86, 46 68, 68 48 C 82 32, 58 14, 74 -2',
                    ],
                  }}
                  transition={{ duration: 5.1, repeat: Infinity, ease: 'easeInOut' }}
                />
              </g>

              {/* Soft Rising Smoke Wisps */}
              {[0, 1, 2, 3, 4].map((i) => (
                <motion.circle
                  key={i}
                  cx={52 + (i % 2 === 0 ? -4 : 6)}
                  cy={98}
                  r={4 + i}
                  fill={isLight ? '#94A3B8' : '#CBD5E1'}
                  filter="url(#smokeBlur)"
                  animate={{
                    cy: [100, 14],
                    cx: [52, 52 + Math.sin(i * 1.4) * 24],
                    opacity: [0, 0.45, 0],
                    scale: [0.7, 2.2],
                  }}
                  transition={{
                    duration: 3.2,
                    delay: i * 0.6,
                    repeat: Infinity,
                    ease: 'easeOut',
                  }}
                />
              ))}

              {/* Cast Shadow on Surface */}
              <ellipse cx="136" cy="138" rx="88" ry="8" fill={isLight ? 'rgba(15,23,42,0.14)' : 'rgba(0,0,0,0.45)'} />

              {/* 3D Tilted Cigarette Group */}
              <g transform="rotate(-6 135 115)">
                {/* Paper Shaft */}
                <rect x="64" y="103" width="110" height="24" rx="2" fill="url(#paperCyl)" />
                {/* Subtle Paper Rib Lines */}
                {[78, 94, 110, 126, 142, 158].map((rx) => (
                  <line key={rx} x1={rx} y1="104" x2={rx} y2="126" stroke="rgba(148,163,184,0.18)" strokeWidth="1" />
                ))}

                {/* Metallic Gold Divider Band */}
                <rect x="172" y="103" width="4" height="24" fill="url(#goldRing)" />

                {/* Cork Filter Body */}
                <rect x="176" y="103" width="48" height="24" rx="3" fill="url(#corkCyl)" />
                {/* Filter Speckle Texture */}
                {[
                  [184, 109], [192, 119], [199, 108], [206, 117], [213, 111], [188, 114], [202, 122], [216, 120],
                ].map(([cx, cy], idx) => (
                  <circle key={idx} cx={cx} cy={cy} r="1.2" fill="#FDE68A" opacity="0.45" />
                ))}
                {/* 3D Filter End Cap */}
                <ellipse cx="223" cy="115" rx="4.5" ry="12" fill="#92400E" />
                <ellipse cx="223.5" cy="115" rx="3" ry="9.5" fill="#F5F5F4" opacity="0.85" />

                {/* Charred Ash Tip */}
                <path
                  d="M 54 103 L 66 103 L 66 127 L 54 127 C 50 123, 49 107, 54 103 Z"
                  fill="url(#ashCap)"
                />

                {/* Pulsing Glowing Ember Tip */}
                <motion.ellipse
                  cx="51"
                  cy="115"
                  rx="5.5"
                  ry="11"
                  fill="url(#emberCore)"
                  filter="url(#emberGlow)"
                  animate={{ opacity: [0.8, 1, 0.8], scale: [0.96, 1.07, 0.96] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                />

                {/* Tiny Glowing Micro-Sparks */}
                {[0, 1, 2].map((s) => (
                  <motion.circle
                    key={s}
                    cx={48}
                    cy={112}
                    r="1.4"
                    fill="#FACC15"
                    animate={{
                      cx: [48, 40 - s * 5],
                      cy: [112, 92 - s * 8],
                      opacity: [0, 1, 0],
                    }}
                    transition={{ duration: 1.8, delay: s * 0.55, repeat: Infinity }}
                  />
                ))}
              </g>
            </svg>
          </motion.div>

          {/* RIGHT: Elevated Weekly, Monthly, Annual Readout Pills */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 600 }}>Weekly Eq.</div>
                <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: '#F59E0B', lineHeight: 1.1 }}>
                  {Math.round(cigarettesWeekly * (1 - clampedReduction) * 10) / 10}
                </div>
              </div>
              <span className="badge badge-yellow">7 Days</span>
            </div>

            <div
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 600 }}>Monthly Eq.</div>
                <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: '#EF4444', lineHeight: 1.1 }}>
                  {Math.max(1, Math.round(cigarettesMonthly * (1 - clampedReduction)))}
                </div>
              </div>
              <span className="badge badge-red">30 Days</span>
            </div>

            <div
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 600 }}>Annual Load</div>
                <div className="tabular-nums" style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.1 }}>
                  ~{yearlyPacks} packs
                </div>
              </div>
              <span className="badge badge-blue">1 Yr</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Protection Shields */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 135px), 1fr))', gap: 10 }}>
        {protections.map((sol) => {
          const active = !!activeShields[sol.id];
          return (
            <button
              key={sol.id}
              type="button"
              onClick={() => toggleShield(sol.id)}
              style={{
                background: active ? (isLight ? '#ECFDF5' : 'rgba(16,185,129,0.12)') : 'var(--bg-hover)',
                border: active ? '1px solid #10B981' : '1px solid var(--border)',
                borderRadius: 14,
                padding: '12px 10px',
                textAlign: 'center',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                position: 'relative',
                transition: 'all 0.18s ease',
                fontFamily: 'inherit',
              }}
            >
              {active && (
                <span
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    background: '#10B981',
                    color: '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Check size={10} strokeWidth={3} />
                </span>
              )}
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: sol.bg,
                  color: sol.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {sol.icon}
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>{sol.name}</div>
              <span className={`badge ${active ? 'badge-green' : sol.badgeCls}`} style={{ fontSize: 10 }}>
                {active ? `Active · ${sol.impact}` : sol.status}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SmokeToxicityCard;
