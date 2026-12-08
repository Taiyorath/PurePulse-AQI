import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

interface Step1Props {
  name: string;
  setName: (name: string) => void;
  age: string;
  setAge: (age: string) => void;
  city: string;
  setCity: (city: string) => void;
  occupation: string;
  setOccupation: (occupation: string) => void;
  healthCondition: string;
  setHealthCondition: (condition: string) => void;
  allergies: string;
  setAllergies: (allergies: string) => void;
  nextStep: () => void;
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--text-primary)',
  marginBottom: 6,
};

const Step1: React.FC<Step1Props> = (props) => {
  const {
    name, setName, age, setAge, city, setCity,
    occupation, setOccupation, healthCondition, setHealthCondition,
    allergies, setAllergies, nextStep,
  } = props;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    nextStep();
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12 }}
      transition={{ duration: 0.25 }}
    >
      <div style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
          Personal Details
        </h3>
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0 }}>
          Tell us about yourself to tailor hyperlocal air quality & respiratory alerts.
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_116px] gap-3.5">
          <div>
            <label htmlFor="name" style={labelStyle}>Full Name *</label>
            <input
              type="text"
              id="name"
              className="input-clean"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="e.g. Likhith Mr"
            />
          </div>
          <div>
            <label htmlFor="age" style={labelStyle}>Age *</label>
            <input
              type="number"
              id="age"
              className="input-clean"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              required
              min="1"
              max="120"
              placeholder="25"
            />
          </div>
        </div>

        <div>
          <label htmlFor="city" style={labelStyle}>Your City / Primary Location *</label>
          <input
            type="text"
            id="city"
            className="input-clean"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            required
            placeholder="e.g. Mysuru, Bengaluru, Pune"
          />
        </div>

        <div>
          <label htmlFor="occupation" style={labelStyle}>Primary Occupation *</label>
          <input
            type="text"
            id="occupation"
            className="input-clean"
            value={occupation}
            onChange={(e) => setOccupation(e.target.value)}
            required
            placeholder="e.g. Software Engineer, Student, Homemaker"
          />
        </div>

        <div>
          <label htmlFor="health" style={labelStyle}>Pre-existing Respiratory / Health Conditions</label>
          <select
            id="health"
            className="input-clean"
            value={healthCondition}
            onChange={(e) => setHealthCondition(e.target.value)}
            style={{ cursor: 'pointer' }}
          >
            <option value="None">None (Healthy)</option>
            <option value="Asthma">Asthma</option>
            <option value="Allergies">Allergies (General Dust/Pollen)</option>
            <option value="PCOD/PCOS">PCOD / PCOS</option>
            <option value="COPD">COPD (Chronic Bronchitis)</option>
            <option value="Other Respiratory Issues">Other Respiratory Issues</option>
            <option value="Heart Condition">Heart / Cardiovascular Condition</option>
          </select>
        </div>

        <div>
          <label htmlFor="allergies" style={labelStyle}>Specific Allergies (Optional)</label>
          <input
            type="text"
            id="allergies"
            className="input-clean"
            value={allergies}
            onChange={(e) => setAllergies(e.target.value)}
            placeholder="e.g. Dust mites, grass pollen, smog"
          />
        </div>

        <div style={{ paddingTop: 8 }}>
          <button type="submit" className="btn-primary" style={{ width: '100%', height: 46 }}>
            <span>Continue to Lifestyle Habits</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </form>
    </motion.div>
  );
};

export default Step1;
