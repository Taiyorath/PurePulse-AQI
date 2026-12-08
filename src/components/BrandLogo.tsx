import React from 'react';
import { useTheme } from '../hooks/useTheme';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showText = true,
  subtitle,
}) => {
  const { isLight } = useTheme();

  const boxSize = size === 'lg' ? 60 : size === 'sm' ? 30 : 36;
  const dotSize = size === 'lg' ? 13 : size === 'sm' ? 6 : 8;
  const gap = size === 'lg' ? 6 : size === 'sm' ? 3 : 3.5;
  const radius = size === 'lg' ? 18 : size === 'sm' ? 9 : 11;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: size === 'lg' ? 14 : 10 }}>
      <div
        style={{
          width: boxSize,
          height: boxSize,
          borderRadius: radius,
          background: isLight ? '#FFFFFF' : '#1E2534',
          border: `1px solid ${isLight ? '#E6E9F0' : '#2E374B'}`,
          boxShadow:
            size === 'lg'
              ? '0 16px 36px -8px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.06)'
              : '0 4px 12px -2px rgba(15, 23, 42, 0.08)',
          display: 'grid',
          gridTemplateColumns: 'repeat(2, auto)',
          placeContent: 'center',
          gap,
          flexShrink: 0,
        }}
      >
        <span
          style={{
            width: dotSize,
            height: dotSize,
            borderRadius: '50%',
            background: '#19B5FE',
            boxShadow: '0 0 8px rgba(25, 181, 254, 0.45)',
          }}
        />
        <span
          style={{
            width: dotSize,
            height: dotSize,
            borderRadius: '50%',
            background: isLight ? '#18181B' : '#F3F4F6',
          }}
        />
        <span
          style={{
            width: dotSize,
            height: dotSize,
            borderRadius: '50%',
            background: isLight ? '#18181B' : '#F3F4F6',
          }}
        />
        <span
          style={{
            width: dotSize,
            height: dotSize,
            borderRadius: '50%',
            background: isLight ? '#18181B' : '#F3F4F6',
          }}
        />
      </div>

      {showText && (
        <div>
          <div
            style={{
              fontSize: size === 'lg' ? 22 : size === 'sm' ? 15 : 17,
              fontWeight: 700,
              color: 'var(--text-primary)',
              letterSpacing: '-0.025em',
              lineHeight: 1.15,
            }}
          >
            PurePulse
          </div>
          {subtitle && (
            <div
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: 'var(--text-muted)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                marginTop: 2,
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BrandLogo;
