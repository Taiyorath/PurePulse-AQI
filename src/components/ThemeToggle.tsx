import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

export const ThemeToggle: React.FC = () => {
  const { theme, isLight, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={`Switch to ${isLight ? 'Dark' : 'Light'} Mode`}
      style={{
        height: 36,
        padding: '0 12px',
        borderRadius: 10,
        background: isLight ? '#FFFFFF' : '#161B26',
        border: `1px solid ${isLight ? '#E6E9F0' : '#262D3D'}`,
        color: isLight ? '#111827' : '#F3F4F6',
        fontSize: 12,
        fontWeight: 600,
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        boxShadow: isLight ? '0 1px 2px rgba(15, 23, 42, 0.04)' : '0 2px 6px rgba(0,0,0,0.25)',
        transition: 'all 0.18s ease',
        fontFamily: 'inherit',
      }}
    >
      {isLight ? (
        <Sun size={14} style={{ color: '#F59E0B' }} />
      ) : (
        <Moon size={14} style={{ color: '#38BDF8' }} />
      )}
      <span className="hidden sm:inline">{theme === 'light' ? 'Light' : 'Dark'}</span>
    </button>
  );
};

export default ThemeToggle;
