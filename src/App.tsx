import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase/config';
import type { User } from 'firebase/auth';

import AuthPage from './pages/AuthPage';
import ProfileSetup from './pages/ProfileSetup/ProfileSetup';
import Dashboard from './pages/Dashboard';
import AirQualityHotspotDetection from './components/AirQualityHotspotDetection';
import RealTimeMLDashboard from './components/RealTimeMLDashboard';
import AirQualityNews from './components/AirQualityNews';
import FutureHealthAdvisory from './components/FutureHealthAdvisory';
import BrandLogo from './components/BrandLogo';

// ── Branded Loading Screen ─────────────────────────────────────────────────
const LoadingScreen = () => (
  <div
    className="bg-dot-grid"
    style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    }}
  >
    <div
      className="bento-card"
      style={{
        padding: '36px 44px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 14,
      }}
    >
      <BrandLogo size="lg" showText={false} />
      <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.025em' }}>
        PurePulse
      </div>
      <div style={{ fontSize: 12, color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 600 }}>
        Hyperlocal AQI & Health AI
      </div>
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 6 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 7, height: 7, borderRadius: '50%', background: i === 0 ? '#19B5FE' : '#1E78FF',
            animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
          }} />
        ))}
      </div>
      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.35; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  </div>
);

export interface AppUserProfile {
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

// ── Protected Route ───────────────────────────────────────────────────────────
const ProtectedRoute: React.FC<{ user: User | null; userProfile: AppUserProfile | null; loading: boolean }> = ({ user, userProfile, loading }) => {
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (!userProfile) return <Navigate to="/complete-profile" replace />;
  return <Outlet />;
};

// ── App ───────────────────────────────────────────────────────────────────────
const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<AppUserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const fetchUserProfile = async (currentUser: User) => {
    const docRef = doc(db, 'users', currentUser.uid);
    const docSnap = await getDoc(docRef);
    setUserProfile(docSnap.exists() ? (docSnap.data() as AppUserProfile) : null);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setLoading(true);
      if (currentUser) {
        // Accept Google-authenticated users even without email verification
        if (currentUser.emailVerified || currentUser.providerData.some(p => p.providerId === 'google.com')) {
          setUser(currentUser);
          await fetchUserProfile(currentUser);
        } else {
          setUser(null);
          setUserProfile(null);
        }
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleProfileCompletion = async () => {
    if (user) {
      await fetchUserProfile(user);
    }
  };

  return (
    <Routes>
      <Route
        path="/login"
        element={!user ? <AuthPage error={authError} setError={setAuthError} /> : <Navigate to="/" replace />}
      />
      <Route
        path="/complete-profile"
        element={
          user && !userProfile
            ? <ProfileSetup user={user} onProfileComplete={handleProfileCompletion} />
            : <Navigate to="/" replace />
        }
      />

      {/* Protected routes */}
      <Route element={<ProtectedRoute user={user} userProfile={userProfile} loading={loading} />}>
        <Route path="/" element={<Dashboard user={user!} profile={userProfile!} />} />
      </Route>

      {/* Air Quality routes */}
      <Route path="/air-quality"          element={<AirQualityHotspotDetection />} />
      <Route path="/hotspot-detection"    element={<AirQualityHotspotDetection />} />
      <Route path="/intelligence"         element={<RealTimeMLDashboard />} />
      <Route path="/air-quality-news"     element={<AirQualityNews />} />
      <Route path="/air-quality-videos"   element={<AirQualityNews initialTab="videos" />} />
      <Route path="/future-health-advisory" element={<FutureHealthAdvisory />} />

      <Route path="*" element={<Navigate to={user && userProfile ? '/' : '/login'} replace />} />
    </Routes>
  );
};

export default App;