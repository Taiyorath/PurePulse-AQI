import React, { useState } from 'react';
import { db } from '../../firebase/config';
import { doc, setDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { motion, AnimatePresence } from 'framer-motion';
import Step1 from './Step1';
import Step2 from './Step2';
import BrandLogo from '../../components/BrandLogo';
import ThemeToggle from '../../components/ThemeToggle';

interface ProfileSetupProps {
  user: User;
  onProfileComplete: () => void;
}

const ProfileSetup: React.FC<ProfileSetupProps> = ({ user, onProfileComplete }) => {
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [city, setCity] = useState('');
  const [occupation, setOccupation] = useState('');
  const [healthCondition, setHealthCondition] = useState('None');
  const [allergies, setAllergies] = useState('');
  const [morningWalk, setMorningWalk] = useState('No');
  const [morningWalkTime, setMorningWalkTime] = useState('');
  const [eveningWalk, setEveningWalk] = useState('No');
  const [eveningWalkTime, setEveningWalkTime] = useState('');
  const [sensitiveToDust, setSensitiveToDust] = useState('No');
  const [commuteMode, setCommuteMode] = useState('Work from Home');
  const [indoorAirPurifier, setIndoorAirPurifier] = useState('No');
  const [travelFrequency, setTravelFrequency] = useState('Rarely');

  const nextStep = () => {
    if (name && age && city && occupation) {
      setError('');
      setStep(step + 1);
    } else {
      setError('Please fill out all required fields: Name, Age, City, and Occupation.');
    }
  };

  const prevStep = () => setStep(step - 1);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      await setDoc(doc(db, 'users', user.uid), {
        name,
        email: user.email,
        age: parseInt(age) || 25,
        city,
        occupation,
        healthCondition,
        allergies,
        morningWalk,
        morningWalkTime,
        eveningWalk,
        eveningWalkTime,
        sensitiveToDust,
        commuteMode,
        indoorAirPurifier,
        travelFrequency,
        profileComplete: true,
        lastUpdated: new Date(),
      });

      onProfileComplete();
    } catch (err) {
      console.error(err);
      setError('Failed to save profile. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <div
      className="bg-dot-grid"
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '28px 16px',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bento-card p-5 sm:p-8"
        style={{
          width: '100%',
          maxWidth: 620,
          borderRadius: 24,
          boxShadow: 'var(--shadow-float)',
        }}
      >
        {/* Brand Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 26 }}>
          <BrandLogo size="md" subtitle="Health Profile Setup" />
          <ThemeToggle />
        </div>

        {/* Step Progress Header */}
        <div
          style={{
            background: 'var(--bg-muted)',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: '14px 16px',
            marginBottom: 24,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: step === 1 ? 'var(--accent)' : 'var(--text-primary)' }}>
              1. Personal Details
            </span>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: step === 2 ? 'var(--accent)' : 'var(--text-muted)' }}>
              2. Lifestyle & Health
            </span>
          </div>
          <div className="progress-bar" style={{ height: 7 }}>
            <motion.div
              className="progress-fill"
              style={{ background: 'linear-gradient(90deg, #19B5FE, #1E78FF)' }}
              initial={{ width: '50%' }}
              animate={{ width: step === 1 ? '50%' : '100%' }}
              transition={{ duration: 0.35, ease: 'easeInOut' }}
            />
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div
            style={{
              marginBottom: 18,
              padding: '12px 14px',
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: 12,
              color: '#DC2626',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {error}
          </div>
        )}

        {/* Step Forms */}
        <AnimatePresence mode="wait">
          {step === 1 && (
            <Step1
              name={name} setName={setName}
              age={age} setAge={setAge}
              city={city} setCity={setCity}
              occupation={occupation} setOccupation={setOccupation}
              healthCondition={healthCondition} setHealthCondition={setHealthCondition}
              allergies={allergies} setAllergies={setAllergies}
              nextStep={nextStep}
            />
          )}

          {step === 2 && (
            <Step2
              morningWalk={morningWalk} setMorningWalk={setMorningWalk}
              morningWalkTime={morningWalkTime} setMorningWalkTime={setMorningWalkTime}
              eveningWalk={eveningWalk} setEveningWalk={setEveningWalk}
              eveningWalkTime={eveningWalkTime} setEveningWalkTime={setEveningWalkTime}
              sensitiveToDust={sensitiveToDust} setSensitiveToDust={setSensitiveToDust}
              commuteMode={commuteMode} setCommuteMode={setCommuteMode}
              indoorAirPurifier={indoorAirPurifier} setIndoorAirPurifier={setIndoorAirPurifier}
              travelFrequency={travelFrequency} setTravelFrequency={setTravelFrequency}
              prevStep={prevStep}
              handleSave={handleSave}
              isLoading={isLoading}
            />
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default ProfileSetup;
