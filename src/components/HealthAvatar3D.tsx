import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export type HealthConditionTab = 'asthma' | 'heart' | 'allergies' | 'sinus' | 'coldflu' | 'copd';

interface HealthAvatar3DProps {
  condition: HealthConditionTab;
  avgAQI: number;
  riskLevel: string;
  badgeCls: string;
  conditionTitle: string;
}

function getAQIAccent(aqi: number): string {
  if (aqi <= 50) return '#10B981';
  if (aqi <= 100) return '#F59E0B';
  if (aqi <= 150) return '#F97316';
  if (aqi <= 200) return '#EF4444';
  return '#8B5CF6';
}

export const HealthAvatar3D: React.FC<HealthAvatar3DProps> = ({
  condition,
  avgAQI,
  riskLevel,
  badgeCls,
  conditionTitle,
}) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const accent = getAQIAccent(avgAQI);
  const wearMask = avgAQI > 100;
  const breathDuration = avgAQI > 150 ? 1.35 : avgAQI > 100 ? 1.8 : 2.5;
  const heartDuration = avgAQI > 150 ? 0.68 : avgAQI > 100 ? 0.82 : 1.0;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({ x: -ny * 10, y: nx * 12 });
  };

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  const actionMeta: Record<HealthConditionTab, { actionLabel: string; metric: string }> = {
    asthma: {
      actionLabel: avgAQI > 100 ? 'Inhaler Ready · Deep Breath' : 'Steady Airway Expansion',
      metric: `${avgAQI > 150 ? 24 : avgAQI > 100 ? 20 : 16} breaths/min`,
    },
    heart: {
      actionLabel: avgAQI > 100 ? 'Elevated Cardiac Pulse' : 'Calm Sinus Rhythm',
      metric: `${avgAQI > 150 ? 96 : avgAQI > 100 ? 84 : 72} bpm`,
    },
    allergies: {
      actionLabel: avgAQI > 100 ? 'Pollen & Dust Irritation' : 'Clear Nasal Passage',
      metric: avgAQI > 100 ? 'Mask Advised' : 'Low Allergen Load',
    },
    sinus: {
      actionLabel: avgAQI > 100 ? 'Relieving Sinus Pressure' : 'Balanced Sinus Flow',
      metric: `${riskLevel} Pressure`,
    },
    coldflu: {
      actionLabel: avgAQI > 100 ? 'Thermal & Airway Shield' : 'Warm Recovery Mode',
      metric: avgAQI > 100 ? 'Stay Indoors' : 'Stable Recovery',
    },
    copd: {
      actionLabel: avgAQI > 100 ? 'Pursed-Lip Breathing Aid' : 'Protected Airway Flow',
      metric: avgAQI > 100 ? 'HEPA Filter On' : 'SpO₂ Optimal',
    },
  };

  const currentMeta = actionMeta[condition];

  // Dynamic arm poses per condition
  const renderArms = () => {
    if (condition === 'asthma') {
      return (
        <g>
          {/* Left arm relaxed */}
          <motion.path
            d="M -26 -24 Q -38 -4 -30 16"
            fill="none"
            stroke="url(#skinGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            animate={{ d: ['M -26 -24 Q -38 -4 -30 16', 'M -26 -24 Q -39 -2 -31 18', 'M -26 -24 Q -38 -4 -30 16'] }}
            transition={{ duration: breathDuration, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* Right arm holding inhaler near mouth */}
          <motion.g
            animate={{ y: [0, -3, 0], rotate: [0, -4, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            style={{ originX: '24px', originY: '-20px' }}
          >
            <path d="M 26 -24 Q 40 -12 16 -36" fill="none" stroke="url(#skinGrad)" strokeWidth="10" strokeLinecap="round" />
            {/* 3D Blue Inhaler */}
            <rect x="8" y="-50" width="9" height="16" rx="3" fill="#1E78FF" stroke="#1D4ED8" strokeWidth="1" />
            <rect x="10" y="-54" width="5" height="5" rx="1.5" fill="#93C5FD" />
          </motion.g>
        </g>
      );
    }

    if (condition === 'heart') {
      return (
        <g>
          {/* Left arm resting */}
          <path d="M -26 -24 Q -37 -4 -29 18" fill="none" stroke="url(#skinGrad)" strokeWidth="10" strokeLinecap="round" />
          {/* Right hand placed gently over heart */}
          <motion.path
            d="M 26 -24 Q 36 -8 8 -14"
            fill="none"
            stroke="url(#skinGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            animate={{ scale: [1, 1.03, 1] }}
            transition={{ duration: heartDuration, repeat: Infinity, ease: 'easeInOut' }}
          />
        </g>
      );
    }

    if (condition === 'sinus') {
      return (
        <g>
          <path d="M -26 -24 Q -36 -4 -28 18" fill="none" stroke="url(#skinGrad)" strokeWidth="10" strokeLinecap="round" />
          {/* Right hand massaging temple/forehead */}
          <motion.path
            d="M 26 -24 Q 42 -26 22 -64"
            fill="none"
            stroke="url(#skinGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            animate={{ x: [0, -2, 0], y: [0, 2, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          />
        </g>
      );
    }

    if (condition === 'allergies') {
      return (
        <g>
          {/* Left arm raised slightly */}
          <motion.path
            d="M -26 -24 Q -40 -6 -30 14"
            fill="none"
            stroke="url(#skinGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            animate={{ rotate: [0, -4, 0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
          />
          {/* Right arm lifting tissue toward nose */}
          <motion.g
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M 26 -24 Q 38 -14 14 -42" fill="none" stroke="url(#skinGrad)" strokeWidth="10" strokeLinecap="round" />
            <path d="M 6 -48 Q 14 -52 20 -44 L 15 -38 Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
          </motion.g>
        </g>
      );
    }

    if (condition === 'coldflu') {
      return (
        <g>
          {/* Arms hugging torso warmly */}
          <motion.path
            d="M -26 -24 Q -34 -6 -6 -8"
            fill="none"
            stroke="url(#skinGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            animate={{ x: [-1, 1, -1] }}
            transition={{ duration: 0.45, repeat: Infinity }}
          />
          <motion.path
            d="M 26 -24 Q 34 -6 6 -12"
            fill="none"
            stroke="url(#skinGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            animate={{ x: [1, -1, 1] }}
            transition={{ duration: 0.45, repeat: Infinity }}
          />
        </g>
      );
    }

    // COPD: calm breathing posture with hands supporting chest
    return (
      <g>
        <motion.path
          d="M -26 -24 Q -38 -6 -22 14"
          fill="none"
          stroke="url(#skinGrad)"
          strokeWidth="10"
          strokeLinecap="round"
          animate={{ y: [0, -2, 0] }}
          transition={{ duration: breathDuration, repeat: Infinity }}
        />
        <motion.path
          d="M 26 -24 Q 38 -6 22 14"
          fill="none"
          stroke="url(#skinGrad)"
          strokeWidth="10"
          strokeLinecap="round"
          animate={{ y: [0, -2, 0] }}
          transition={{ duration: breathDuration, repeat: Infinity }}
        />
      </g>
    );
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      style={{
        background: 'var(--bg-hover)',
        border: '1px solid var(--border)',
        borderRadius: 18,
        padding: '18px 14px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        perspective: 800,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Dynamic Ambient Halo */}
      <div
        style={{
          position: 'absolute',
          top: '18%',
          width: 150,
          height: 150,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${accent}24 0%, transparent 70%)`,
          pointerEvents: 'none',
          filter: 'blur(4px)',
        }}
      />

      {/* 3D Tilting Stage */}
      <motion.div
        animate={{ rotateX: tilt.x, rotateY: tilt.y }}
        transition={{ type: 'spring', stiffness: 220, damping: 20 }}
        style={{
          transformStyle: 'preserve-3d',
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <svg viewBox="0 0 220 270" style={{ width: '100%', maxWidth: 195, height: 'auto', overflow: 'visible' }}>
          <defs>
            <radialGradient id="skinGrad" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="55%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </radialGradient>

            <linearGradient id="hairGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>

            <linearGradient id="shirtGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="60%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#BAE6FD" />
            </linearGradient>

            <linearGradient id="pantGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="50%" stopColor="#1E78FF" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>

            <radialGradient id="groundShadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(15, 23, 42, 0.22)" />
              <stop offset="100%" stopColor="rgba(15, 23, 42, 0)" />
            </radialGradient>

            <radialGradient id="organGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.85" />
              <stop offset="100%" stopColor={accent} stopOpacity="0.15" />
            </radialGradient>
          </defs>

          {/* Floating Atmospheric Particles around character */}
          {[
            { cx: 42, cy: 52, dur: 3.4, r: 3.5 },
            { cx: 176, cy: 62, dur: 4.1, r: 4 },
            { cx: 34, cy: 132, dur: 3.8, r: 2.8 },
            { cx: 184, cy: 145, dur: 3.1, r: 3.2 },
          ].map((pt, i) => (
            <motion.circle
              key={i}
              cx={pt.cx}
              cy={pt.cy}
              r={pt.r}
              fill={condition === 'allergies' ? '#F59E0B' : accent}
              animate={{
                cy: [pt.cy, pt.cy - 14, pt.cy],
                opacity: avgAQI > 50 ? [0.25, 0.75, 0.25] : [0.15, 0.4, 0.15],
              }}
              transition={{ duration: pt.dur, repeat: Infinity, ease: 'easeInOut', delay: i * 0.35 }}
            />
          ))}

          {/* 3D Ground Shadow */}
          <motion.ellipse
            cx="110"
            cy="248"
            rx="44"
            ry="10"
            fill="url(#groundShadow)"
            animate={{ rx: [44, 40, 44], opacity: [0.9, 0.65, 0.9] }}
            transition={{ duration: breathDuration, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Character Root Group */}
          <g transform="translate(110, 140)">
            <motion.g
              animate={{ y: [0, -3, 0] }}
              transition={{ duration: breathDuration, repeat: Infinity, ease: 'easeInOut' }}
            >
            {/* 3D Legs & Sneakers */}
            <rect x="-15" y="42" width="12" height="52" rx="6" fill="url(#pantGrad)" />
            <rect x="3" y="42" width="12" height="52" rx="6" fill="url(#pantGrad)" />
            <ellipse cx="-10" cy="96" rx="9" ry="5" fill="#1E293B" />
            <ellipse cx="10" cy="96" rx="9" ry="5" fill="#1E293B" />
            <ellipse cx="-10" cy="94.5" rx="7" ry="2.5" fill="#FFFFFF" opacity="0.25" />
            <ellipse cx="10" cy="94.5" rx="7" ry="2.5" fill="#FFFFFF" opacity="0.25" />

            {/* 3D Torso */}
            <motion.g
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              animate={
                condition === 'asthma' || condition === 'copd'
                  ? { scaleX: [1, 1.05, 1], scaleY: [1, 1.03, 1] }
                  : { scaleX: [1, 1.015, 1] }
              }
              transition={{ duration: breathDuration, repeat: Infinity, ease: 'easeInOut' }}
            >
              <path
                d="M -25 -32 C -26 -38, 26 -38, 25 -32 L 29 14 C 29 30, 19 46, 15 46 L -15 46 C -19 46, -29 30, -29 14 Z"
                fill="url(#shirtGrad)"
                stroke="#93C5FD"
                strokeWidth="1.4"
              />
              {/* Specular 3D Chest Highlight */}
              <ellipse cx="-8" cy="-12" rx="10" ry="18" fill="#FFFFFF" opacity="0.45" />
            </motion.g>

            {/* Condition-Specific 3D Organ / Action Overlay on Torso */}
            <AnimatePresence mode="wait">
              {(condition === 'asthma' || condition === 'copd') && (
                <motion.g
                  key="lungs"
                  style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: [0.95, 1.08, 0.95] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: breathDuration, repeat: Infinity, ease: 'easeInOut' }}
                >
                  {/* Trachea */}
                  <line x1="0" y1="-26" x2="0" y2="-8" stroke={accent} strokeWidth="3" strokeLinecap="round" />
                  {/* Left & Right 3D Glowing Lungs */}
                  <path
                    d="M -2 -10 C -14 -14, -20 2, -16 14 C -13 20, -4 18, -2 10 Z"
                    fill="url(#organGlow)"
                    stroke={accent}
                    strokeWidth="1.2"
                  />
                  <path
                    d="M 2 -10 C 14 -14, 20 2, 16 14 C 13 20, 4 18, 2 10 Z"
                    fill="url(#organGlow)"
                    stroke={accent}
                    strokeWidth="1.2"
                  />
                  {/* Breathing Airway Rings */}
                  <motion.circle
                    cx="0"
                    cy="-44"
                    r="8"
                    fill="none"
                    stroke="#19B5FE"
                    strokeWidth="1.5"
                    animate={{ r: [6, 18], opacity: [0.7, 0] }}
                    transition={{ duration: breathDuration, repeat: Infinity }}
                  />
                </motion.g>
              )}

              {condition === 'heart' && (
                <motion.g
                  key="heart"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <motion.path
                    d="M 0 12 C -16 0, -18 -14, -8 -16 C -2 -17, 0 -10, 0 -10 C 0 -10, 2 -17, 8 -16 C 18 -14, 16 0, 0 12 Z"
                    fill="#EF4444"
                    stroke="#FCA5A5"
                    strokeWidth="1.2"
                    style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                    animate={{ scale: [0.92, 1.15, 0.92] }}
                    transition={{ duration: heartDuration, repeat: Infinity, ease: 'easeInOut' }}
                  />
                  {/* Live ECG Pulse Line */}
                  <motion.path
                    d="M -20 22 L -9 22 L -5 14 L 0 28 L 5 18 L 9 22 L 20 22"
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    animate={{ opacity: [0.35, 1, 0.35] }}
                    transition={{ duration: heartDuration, repeat: Infinity }}
                  />
                </motion.g>
              )}

              {condition === 'coldflu' && (
                <motion.g key="coldflu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {/* Warm 3D Scarf */}
                  <rect x="-20" y="-36" width="40" height="12" rx="6" fill="#F97316" />
                  <rect x="4" y="-28" width="11" height="26" rx="4" fill="#EA580C" />
                  {/* Thermometer Badge */}
                  <rect x="-15" y="-4" width="6" height="22" rx="3" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
                  <circle cx="-12" cy="14" r="4" fill="#EF4444" />
                  <rect x="-13.5" y="2" width="3" height="12" rx="1.5" fill="#EF4444" />
                </motion.g>
              )}
            </AnimatePresence>

            {/* Dynamic Arms */}
            {renderArms()}

            {/* 3D Neck & Head */}
            <rect x="-7" y="-44" width="14" height="14" rx="5" fill="url(#skinGrad)" />
            <ellipse cx="0" cy="-64" rx="26" ry="28" fill="url(#skinGrad)" stroke="#F59E0B" strokeWidth="1.2" />
            {/* 3D Forehead Specular Highlight */}
            <ellipse cx="-8" cy="-76" rx="9" ry="5" fill="#FFFFFF" opacity="0.35" transform="rotate(-18 -8 -76)" />

            {/* 3D Hair */}
            <path
              d="M -26 -68 C -29 -92, 29 -92, 26 -68 C 20 -75, -20 -75, -26 -68 Z"
              fill="url(#hairGrad)"
            />

            {/* Condition-Specific Facial Indicators */}
            {condition === 'sinus' && (
              <motion.g
                animate={{ opacity: [0.35, 0.9, 0.35], scale: [0.95, 1.08, 0.95] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <ellipse cx="-9" cy="-70" rx="6" ry="3.5" fill="#F97316" opacity="0.7" />
                <ellipse cx="9" cy="-70" rx="6" ry="3.5" fill="#F97316" opacity="0.7" />
                <ellipse cx="0" cy="-58" rx="4" ry="6" fill="#EF4444" opacity="0.55" />
              </motion.g>
            )}

            {/* Eyes */}
            <ellipse cx="-9" cy="-64" rx="3.2" ry="4" fill="#1E293B" />
            <ellipse cx="9" cy="-64" rx="3.2" ry="4" fill="#1E293B" />
            <circle cx="-10" cy="-65.5" r="1.1" fill="#FFFFFF" />
            <circle cx="8" cy="-65.5" r="1.1" fill="#FFFFFF" />

            {/* Rosy Cheeks for Allergies / Cold */}
            {(condition === 'allergies' || condition === 'coldflu') && (
              <>
                <ellipse cx="-15" cy="-56" rx="4.5" ry="2.5" fill="#FB7185" opacity="0.55" />
                <ellipse cx="15" cy="-56" rx="4.5" ry="2.5" fill="#FB7185" opacity="0.55" />
              </>
            )}

            {/* Mouth or 3D N95 Mask when AQI > 100 */}
            {wearMask ? (
              <g>
                <line x1="-25" y1="-58" x2="-15" y2="-54" stroke="#E2E8F0" strokeWidth="1.5" />
                <line x1="25" y1="-58" x2="15" y2="-54" stroke="#E2E8F0" strokeWidth="1.5" />
                <path
                  d="M -16 -56 Q 0 -60 16 -56 L 13 -42 Q 0 -37 -13 -42 Z"
                  fill="#FFFFFF"
                  stroke="#93C5FD"
                  strokeWidth="1.4"
                />
                <circle cx="6" cy="-49" r="3" fill="#E0F2FE" stroke="#60A5FA" strokeWidth="1" />
              </g>
            ) : (
              <path
                d={
                  avgAQI > 80
                    ? 'M -8 -49 Q 0 -51 8 -49'
                    : 'M -9 -50 Q 0 -44 9 -50'
                }
                stroke="#374151"
                strokeWidth="2.2"
                fill="none"
                strokeLinecap="round"
              />
            )}
            </motion.g>
          </g>
        </svg>
      </motion.div>

      {/* Condition Action Telemetry */}
      <div style={{ textAlign: 'center', marginTop: 6, width: '100%' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
          {currentMeta.actionLabel}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className={`badge ${badgeCls}`}>
            {riskLevel} Risk · {conditionTitle}
          </span>
          <span className="tech-tag tabular-nums">{currentMeta.metric}</span>
        </div>
      </div>
    </div>
  );
};

export default HealthAvatar3D;
