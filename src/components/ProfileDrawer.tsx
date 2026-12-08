import React from 'react';
import type { User } from 'firebase/auth';
import { X, User as UserIcon, Activity, HeartPulse, Home } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

interface ProfileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  profile: {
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
  };
}

const ProfileDrawer: React.FC<ProfileDrawerProps> = ({ isOpen, onClose, user, profile }) => {
  const { isLight } = useTheme();
  if (!isOpen) return null;

  const infoTile = (label: string, value: React.ReactNode, accentColor?: string) => (
    <div
      style={{
        background: 'var(--bg-hover)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '12px 14px',
      }}
    >
      <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        {label}
      </div>
      <div
        style={{
          fontSize: 14.5,
          fontWeight: 700,
          color: accentColor || 'var(--text-primary)',
          marginTop: 3,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {value}
      </div>
    </div>
  );

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: isLight ? 'rgba(15, 23, 42, 0.28)' : 'rgba(2, 6, 23, 0.72)',
        backdropFilter: 'blur(8px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bento-card"
        style={{
          borderRadius: 24,
          maxWidth: 620,
          width: '100%',
          maxHeight: '90vh',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-float)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-surface)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                background: isLight ? '#EFF6FF' : 'rgba(59,130,246,0.16)',
                color: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <UserIcon size={16} />
            </div>
            <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Your Health Profile</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary"
            style={{ width: 32, height: 32, padding: 0, borderRadius: '50%' }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6" style={{ overflowY: 'auto', flex: 1, background: 'var(--bg-canvas)' }}>
          {/* Avatar Banner */}
          <div
            className="bento-card"
            style={{
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              marginBottom: 16,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #1E78FF, #19B5FE)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 10,
                boxShadow: '0 10px 24px rgba(30, 120, 255, 0.28)',
              }}
            >
              <span style={{ fontSize: 28, fontWeight: 800, color: '#ffffff' }}>
                {(profile.name || user.email || 'U')[0].toUpperCase()}
              </span>
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 3px 0' }}>
              {profile.name || 'User Profile'}
            </h3>
            <p style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 600, margin: 0 }}>
              {user.email}
            </p>
          </div>

          {/* Basic Information */}
          <div className="bento-card" style={{ padding: 18, marginBottom: 14 }}>
            <h4 style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
              <UserIcon size={14} /> Basic Information
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 175px), 1fr))', gap: 10 }}>
              {infoTile('Age', `${profile.age || '--'} years`)}
              {infoTile('Email', user.email || '—')}
              {infoTile('City', profile.city || 'Mysuru')}
              {infoTile('Occupation', profile.occupation || '—')}
            </div>
          </div>

          {/* Health Profile */}
          <div className="bento-card" style={{ padding: 18, marginBottom: 14 }}>
            <h4 style={{ fontSize: 12.5, fontWeight: 700, color: '#0284C7', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
              <HeartPulse size={14} /> Health Profile
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 175px), 1fr))', gap: 10 }}>
              {infoTile('Health Condition', profile.healthCondition || 'None')}
              {infoTile('Allergies', profile.allergies || 'None')}
              {infoTile(
                'Sensitive to Dust',
                profile.sensitiveToDust || 'No',
                profile.sensitiveToDust === 'Yes' ? '#EF4444' : '#10B981'
              )}
            </div>
          </div>

          {/* Activity Preferences */}
          <div className="bento-card" style={{ padding: 18, marginBottom: 14 }}>
            <h4 style={{ fontSize: 12.5, fontWeight: 700, color: '#7C3AED', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Activity size={14} /> Activity &amp; Routines
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 175px), 1fr))', gap: 10 }}>
              {infoTile('Morning Walk', profile.morningWalk === 'Yes' ? `Yes, at ${profile.morningWalkTime}` : 'No')}
              {infoTile('Evening Walk', profile.eveningWalk === 'Yes' ? `Yes, at ${profile.eveningWalkTime}` : 'No')}
            </div>
          </div>

          {/* Environment & Lifestyle */}
          <div className="bento-card" style={{ padding: 18 }}>
            <h4 style={{ fontSize: 12.5, fontWeight: 700, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Home size={14} /> Environment &amp; Lifestyle
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 175px), 1fr))', gap: 10 }}>
              {infoTile('Travel Frequency', profile.travelFrequency || 'Rarely')}
              {infoTile(
                'Indoor Air Purifier',
                profile.indoorAirPurifier || 'No',
                profile.indoorAirPurifier === 'Yes' ? '#10B981' : '#F59E0B'
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileDrawer;
