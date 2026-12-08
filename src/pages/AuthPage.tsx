import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Clock, ShieldCheck, Sparkles, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { auth, googleProvider, sendEmailVerification } from '../firebase/config';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import BrandLogo from '../components/BrandLogo';
import ThemeToggle from '../components/ThemeToggle';
import { useTheme } from '../hooks/useTheme';

interface AuthPageProps {
  error: string;
  setError: (error: string) => void;
}

const AuthPage: React.FC<AuthPageProps> = ({ error, setError }) => {
  const { isLight } = useTheme();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAuthAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setIsLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(userCredential.user);
        setMessage('Verification email sent! Please verify your email before logging in.');
      }
    } catch (err) {
      if (err instanceof FirebaseError) {
        const messages: Record<string, string> = {
          'auth/user-not-found': 'No account found with this email.',
          'auth/wrong-password': 'Incorrect password.',
          'auth/email-already-in-use': 'This email is already in use.',
          'auth/invalid-email': 'Invalid email format.',
          'auth/weak-password': 'Password must be at least 6 characters.',
          'auth/invalid-credential': 'Invalid email or password.',
          'auth/too-many-requests': 'Too many attempts. Please try again later.',
        };
        setError(messages[err.code] || 'An error occurred. Please try again.');
      } else {
        setError('An unknown error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setIsGoogleLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err instanceof FirebaseError && err.code !== 'auth/popup-closed-by-user') {
        setError('Google sign-in failed. Please try again.');
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const switchMode = (login: boolean) => {
    setIsLogin(login);
    setError('');
    setMessage('');
    setEmail('');
    setPassword('');
  };

  const cityRows = [
    { city: 'Mysuru', aqi: 42, pct: 24, color: '#10B981', tag: 'Good', badgeBg: '#ECFDF5', badgeColor: '#059669' },
    { city: 'Bangalore', aqi: 68, pct: 42, color: '#19B5FE', tag: 'Moderate', badgeBg: '#E0F2FE', badgeColor: '#0284C7' },
    { city: 'Mumbai', aqi: 114, pct: 64, color: '#F59E0B', tag: 'Sensitive', badgeBg: '#FEF3C7', badgeColor: '#D97706' },
    { city: 'Delhi', aqi: 178, pct: 86, color: '#EF4444', tag: 'Unhealthy', badgeBg: '#FEF2F2', badgeColor: '#DC2626' },
  ];

  return (
    <div
      className="bg-dot-grid"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        padding: '16px',
      }}
    >
      {/* Top Floating Nav Bar (Image 1 inspired) */}
      <header
        className="bento-card px-3.5 py-2.5 sm:px-5 sm:py-3"
        style={{
          maxWidth: 1120,
          width: '100%',
          margin: '0 auto 16px',
          borderRadius: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <BrandLogo size="sm" subtitle="Hyperlocal AQI AI" />

        <div className="hidden md:flex" style={{ alignItems: 'center', gap: 24, fontSize: 13.5, fontWeight: 500, color: 'var(--text-secondary)' }}>
          <span>Live Sensors</span>
          <span>ML Forecasting</span>
          <span>GIS Hotspots</span>
          <span>Health AI</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => switchMode(!isLogin)}
            className="btn-secondary"
            style={{ height: 36, padding: '0 14px', fontSize: 13 }}
          >
            {isLogin ? 'Create account' : 'Sign in'}
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <div
        style={{
          flex: 1,
          maxWidth: 1120,
          width: '100%',
          margin: '0 auto',
        }}
        className="grid grid-cols-1 lg:grid-cols-[1.2fr_430px] gap-6 items-center"
      >
        {/* ── LEFT: CHRONOTASK-INSPIRED SHOWCASE ─────────────────────────────── */}
        <div
          className="bento-card bg-dot-grid p-5 sm:p-7"
          style={{
            position: 'relative',
            overflow: 'hidden',
            borderRadius: 24,
          }}
        >
          {/* Floating Yellow Sticky Note (top-left) */}
          <motion.div
            initial={{ opacity: 0, y: -12, rotate: -4 }}
            animate={{ opacity: 1, y: 0, rotate: -3 }}
            transition={{ duration: 0.6 }}
            className="hidden sm:block"
            style={{
              position: 'absolute',
              top: 24,
              left: 24,
              width: 176,
              background: isLight ? '#FEF08A' : '#423815',
              color: isLight ? '#1F2937' : '#FEF3C7',
              padding: '16px 14px 14px',
              borderRadius: 12,
              boxShadow: '0 14px 28px -8px rgba(15, 23, 42, 0.14)',
              border: isLight ? '1px solid #FDE047' : '1px solid #715D1B',
              fontSize: 11.5,
              lineHeight: 1.45,
              fontWeight: 600,
            }}
          >
            <div
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: '#EF4444',
                margin: '-6px auto 8px',
                boxShadow: '0 2px 4px rgba(239,68,68,0.4)',
              }}
            />
            Track PM2.5 spikes, check morning walk safety & get personalized asthma alerts.
            <div
              style={{
                position: 'absolute',
                bottom: -14,
                right: 12,
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                boxShadow: '0 8px 18px rgba(15,23,42,0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 6,
                  background: '#1E78FF',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Check size={12} strokeWidth={3} />
              </div>
            </div>
          </motion.div>

          {/* Floating Clock/Alert Tile (top-right) */}
          <motion.div
            initial={{ opacity: 0, y: -12, rotate: 4 }}
            animate={{ opacity: 1, y: 0, rotate: 3 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="hidden sm:flex bento-card"
            style={{
              position: 'absolute',
              top: 26,
              right: 24,
              padding: '12px 14px',
              borderRadius: 16,
              alignItems: 'center',
              gap: 10,
              boxShadow: 'var(--shadow-float)',
            }}
          >
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: isLight ? '#F1F3F6' : '#1E2534',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#111827',
              }}
            >
              <Clock size={17} style={{ color: 'var(--text-primary)' }} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)' }}>Live Feed</div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#0284C7',
                  background: isLight ? '#E0F2FE' : 'rgba(14,165,233,0.16)',
                  padding: '2px 7px',
                  borderRadius: 6,
                  marginTop: 2,
                }}
              >
                {currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} IST
              </div>
            </div>
          </motion.div>

          {/* Center Hero */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="pt-2 pb-5 sm:pt-14 sm:pb-7"
            style={{
              textAlign: 'center',
              maxWidth: 500,
              margin: '0 auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
              <BrandLogo size="lg" showText={false} />
            </div>

            <h1
              style={{
                fontSize: 'clamp(30px, 3.6vw, 42px)',
                fontWeight: 700,
                lineHeight: 1.12,
                letterSpacing: '-0.035em',
                marginBottom: 12,
                color: 'var(--text-primary)',
              }}
            >
              Breathe smart, track air
              <br />
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>all in one place</span>
            </h1>

            <p style={{ fontSize: 14.5, color: 'var(--text-secondary)', marginBottom: 18 }}>
              Hyperlocal IoT + Government API air quality intelligence with 24-hr ML forecasts and tailored health advisories.
            </p>

            <div style={{ display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
              <span className="badge badge-cyan">14,872+ Sensors</span>
              <span className="badge badge-blue">24h ML Forecast</span>
              <span className="badge badge-green">Asthma & COPD AI</span>
            </div>
          </motion.div>

          {/* Bottom Tactile Bento Cards (Image 1 & 2 inspired) */}
          <div className="grid grid-cols-1 sm:grid-cols-[1.25fr_0.75fr] gap-3.5">
            {/* Today's Air Card */}
            <div className="bento-card" style={{ padding: '16px 18px', borderRadius: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>Today&apos;s Air Quality</span>
                <span className="live-pulse" style={{ fontSize: 11, fontWeight: 600, color: '#10B981' }}>Live</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {cityRows.map((row) => (
                  <div key={row.city} className="grid grid-cols-[68px_1fr_34px] sm:grid-cols-[76px_1fr_38px] items-center gap-2.5">
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>{row.city}</span>
                    <div className="progress-bar" style={{ height: 7 }}>
                      <div className="progress-fill" style={{ width: `${row.pct}%`, background: row.color }} />
                    </div>
                    <span className="tabular-nums" style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', textAlign: 'right' }}>
                      {row.aqi}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Model Accuracy Ring Card (Image 2 "75%" card inspired) */}
            <div
              className="bento-card"
              style={{
                padding: '16px',
                borderRadius: 20,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 10 }}>
                ML Accuracy
              </div>
              <div style={{ position: 'relative', width: 78, height: 78 }}>
                <svg width="78" height="78" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="32" fill="none" stroke="var(--bg-muted)" strokeWidth="9" />
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 32}
                    strokeDashoffset={2 * Math.PI * 32 * 0.13}
                    transform="rotate(-90 40 40)"
                  />
                </svg>
                <div
                  className="tabular-nums"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 16,
                    fontWeight: 800,
                    color: 'var(--text-primary)',
                  }}
                >
                  87%
                </div>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8, fontWeight: 500 }}>
                6-hr Forecast Confidence
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT: CLEAN AUTH CARD ────────────────────────────────────────── */}
        <div
          className="bento-card w-full max-w-[440px] mx-auto lg:max-w-none p-5 sm:p-7"
          style={{
            borderRadius: 24,
            boxShadow: 'var(--shadow-float)',
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={isLogin ? 'login' : 'signup'}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
            >
              <div style={{ marginBottom: 26 }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 12 }} className="badge badge-blue">
                  <Sparkles size={12} />
                  <span>{isLogin ? 'PurePulse Workspace' : 'Free Health Account'}</span>
                </div>
                <h2 style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
                  {isLogin ? 'Welcome back' : 'Create your account'}
                </h2>
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
                  {isLogin
                    ? 'Sign in to access your real-time AQI & health dashboard.'
                    : 'Set up your personal air quality and respiratory alert profile.'}
                </p>
              </div>

              {/* Google Sign In */}
              <button
                id="google-signin-btn"
                type="button"
                className="btn-google"
                onClick={handleGoogleSignIn}
                disabled={isGoogleLoading}
                style={{ marginBottom: 20, opacity: isGoogleLoading ? 0.7 : 1 }}
              >
                {isGoogleLoading ? (
                  <div className="spinner" />
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                )}
                <span>{isGoogleLoading ? 'Signing in...' : 'Continue with Google'}</span>
              </button>

              <div className="divider" style={{ marginBottom: 20 }}>or continue with email</div>

              <form onSubmit={handleAuthAction}>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
                    Email address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    className="input-clean"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    autoComplete="email"
                  />
                </div>

                <div style={{ marginBottom: 18 }}>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
                    Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      className="input-clean"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isLogin ? 'Enter your password' : 'Min. 6 characters'}
                      required
                      autoComplete={isLogin ? 'current-password' : 'new-password'}
                      style={{ paddingRight: 44 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: 12,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--text-muted)',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {message && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      style={{
                        padding: '10px 14px',
                        background: isLight ? '#ECFDF5' : 'rgba(16,185,129,0.14)',
                        border: '1px solid #A7F3D0',
                        borderRadius: 12,
                        fontSize: 13,
                        color: '#059669',
                        fontWeight: 600,
                        marginBottom: 14,
                      }}
                    >
                      {message}
                    </motion.div>
                  )}
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      style={{
                        padding: '10px 14px',
                        background: isLight ? '#FEF2F2' : 'rgba(239,68,68,0.14)',
                        border: '1px solid #FECACA',
                        borderRadius: 12,
                        fontSize: 13,
                        color: '#DC2626',
                        fontWeight: 600,
                        marginBottom: 14,
                      }}
                    >
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  id="auth-submit-btn"
                  type="submit"
                  className="btn-primary"
                  disabled={isLoading}
                  style={{ width: '100%', height: 44, fontSize: 14.5 }}
                >
                  {isLoading ? (
                    <>
                      <div className="spinner" style={{ borderTopColor: '#FFFFFF' }} />
                      <span>{isLogin ? 'Signing in...' : 'Creating account...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{isLogin ? 'Sign In' : 'Create Account'}</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>

              <div style={{ marginTop: 22, textAlign: 'center', fontSize: 13.5, color: 'var(--text-secondary)' }}>
                {isLogin ? (
                  <>
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode(false)}
                      style={{ background: 'none', border: 'none', color: 'var(--accent)', fontWeight: 700, cursor: 'pointer', fontSize: 13.5 }}
                    >
                      Sign up free
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode(true)}
                      style={{ background: 'none', border: 'none', color: 'var(--accent)', fontWeight: 700, cursor: 'pointer', fontSize: 13.5 }}
                    >
                      Sign in
                    </button>
                  </>
                )}
              </div>

              <div
                style={{
                  marginTop: 20,
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--bg-muted)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                }}
              >
                <ShieldCheck size={16} style={{ color: '#10B981', flexShrink: 0 }} />
                <span>Personalized AQI alerts adapt to asthma, allergies & daily walk timings.</span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
