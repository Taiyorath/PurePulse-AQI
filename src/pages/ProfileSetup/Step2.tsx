import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Check } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

type Step2Props = {
  morningWalk: string; setMorningWalk: (val: string) => void;
  morningWalkTime: string; setMorningWalkTime: (val: string) => void;
  eveningWalk: string; setEveningWalk: (val: string) => void;
  eveningWalkTime: string; setEveningWalkTime: (val: string) => void;
  sensitiveToDust: string; setSensitiveToDust: (val: string) => void;
  commuteMode: string; setCommuteMode: (val: string) => void;
  indoorAirPurifier: string; setIndoorAirPurifier: (val: string) => void;
  travelFrequency: string; setTravelFrequency: (val: string) => void;
  prevStep: () => void;
  handleSave: (e: React.FormEvent) => Promise<void>;
  isLoading: boolean;
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--text-primary)',
  marginBottom: 8,
};

const RadioOption = ({
  label,
  selected,
  onClick,
  isLight,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  isLight: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    style={{
      padding: '8px 18px',
      borderRadius: 10,
      border: selected ? '1px solid var(--accent)' : '1px solid var(--border)',
      background: selected ? (isLight ? '#EFF6FF' : 'rgba(59,130,246,0.16)') : 'var(--bg-hover)',
      color: selected ? 'var(--accent)' : 'var(--text-secondary)',
      fontWeight: selected ? 700 : 500,
      fontSize: 13,
      cursor: 'pointer',
      fontFamily: 'inherit',
      transition: 'all 0.15s',
    }}
  >
    {label}
  </button>
);

const Step2: React.FC<Step2Props> = (props) => {
  const { isLight } = useTheme();
  const {
    morningWalk, setMorningWalk, morningWalkTime, setMorningWalkTime,
    eveningWalk, setEveningWalk, eveningWalkTime, setEveningWalkTime,
    sensitiveToDust, setSensitiveToDust, commuteMode, setCommuteMode,
    indoorAirPurifier, setIndoorAirPurifier, travelFrequency, setTravelFrequency,
    prevStep, handleSave, isLoading,
  } = props;

  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -12 }}
      transition={{ duration: 0.25 }}
    >
      <div style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
          Lifestyle & Habits
        </h3>
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0 }}>
          These habits calibrate your daily exposure & respiratory alert thresholds.
        </p>
      </div>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={labelStyle}>Do you go for a morning walk or outdoor jog?</label>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <RadioOption isLight={isLight} label="Yes" selected={morningWalk === 'Yes'} onClick={() => setMorningWalk('Yes')} />
            <RadioOption isLight={isLight} label="No" selected={morningWalk === 'No'} onClick={() => { setMorningWalk('No'); setMorningWalkTime(''); }} />
            {morningWalk === 'Yes' && (
              <input
                type="time"
                className="input-clean"
                value={morningWalkTime}
                onChange={(e) => setMorningWalkTime(e.target.value)}
                style={{ width: 140 }}
              />
            )}
          </div>
        </div>

        <div>
          <label style={labelStyle}>Do you go for an evening walk or outdoor activity?</label>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <RadioOption isLight={isLight} label="Yes" selected={eveningWalk === 'Yes'} onClick={() => setEveningWalk('Yes')} />
            <RadioOption isLight={isLight} label="No" selected={eveningWalk === 'No'} onClick={() => { setEveningWalk('No'); setEveningWalkTime(''); }} />
            {eveningWalk === 'Yes' && (
              <input
                type="time"
                className="input-clean"
                value={eveningWalkTime}
                onChange={(e) => setEveningWalkTime(e.target.value)}
                style={{ width: 140 }}
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label style={labelStyle}>Sensitive to dust or fumes?</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <RadioOption isLight={isLight} label="Yes" selected={sensitiveToDust === 'Yes'} onClick={() => setSensitiveToDust('Yes')} />
              <RadioOption isLight={isLight} label="No" selected={sensitiveToDust === 'No'} onClick={() => setSensitiveToDust('No')} />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Indoor air purifier?</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <RadioOption isLight={isLight} label="Yes" selected={indoorAirPurifier === 'Yes'} onClick={() => setIndoorAirPurifier('Yes')} />
              <RadioOption isLight={isLight} label="No" selected={indoorAirPurifier === 'No'} onClick={() => setIndoorAirPurifier('No')} />
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="commute" style={labelStyle}>Primary Mode of Daily Commute</label>
          <select
            id="commute"
            className="input-clean"
            value={commuteMode}
            onChange={(e) => setCommuteMode(e.target.value)}
            style={{ cursor: 'pointer' }}
          >
            <option value="Work from Home">Work from Home / Remote</option>
            <option value="Personal Car">Personal Car (AC)</option>
            <option value="Motorbike/Scooter">Motorbike / Scooter (Open Air)</option>
            <option value="Public Transport">Public Transport (Bus/Metro)</option>
            <option value="Walking/Cycling">Walking / Cycling</option>
          </select>
        </div>

        <div>
          <label htmlFor="travel" style={labelStyle}>How often do you travel between cities?</label>
          <select
            id="travel"
            className="input-clean"
            value={travelFrequency}
            onChange={(e) => setTravelFrequency(e.target.value)}
            style={{ cursor: 'pointer' }}
          >
            <option value="Rarely">Rarely (Occasional)</option>
            <option value="Monthly">Monthly</option>
            <option value="Weekly">Weekly (Frequent Commuter)</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: 10, paddingTop: 8 }}>
          <button type="button" onClick={prevStep} className="btn-secondary" style={{ height: 46 }}>
            <ArrowLeft size={15} />
            <span>Back</span>
          </button>
          <button type="submit" disabled={isLoading} className="btn-primary" style={{ flex: 1, height: 46 }}>
            <Check size={16} />
            <span>{isLoading ? 'Saving Profile...' : 'Complete Setup & Open Dashboard'}</span>
          </button>
        </div>
      </form>
    </motion.div>
  );
};

export default Step2;
