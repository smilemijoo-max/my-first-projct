import type { CSSProperties } from 'react';

type P = { size?: number; color?: string; style?: CSSProperties; className?: string };
const s = { stroke: 'var(--line)', strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export const Star = ({ size = 40, color = 'var(--sun)', style, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={style} className={className} aria-hidden>
    <path d="M24 4.5l5.6 12.2 13.1 1.4-9.8 9 2.8 13-11.7-6.8-11.6 6.9 2.6-13.1-9.9-8.9 13.2-1.5z" fill={color} {...s} />
  </svg>
);

export const Heart = ({ size = 40, color = 'var(--tomato)', style, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={style} className={className} aria-hidden>
    <path d="M24 41C11 32 5 24.5 6.2 16.8 7.4 9.6 16 7.3 20.6 12.4c1.5 1.6 2.6 3.2 3.4 4.6.9-1.6 2-3.1 3.6-4.7 4.9-4.8 13.3-2.4 14.3 4.9C43 24.6 36.6 32.3 24 41z" fill={color} {...s} />
  </svg>
);

export const Sun = ({ size = 60, color = 'var(--sun)', style, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 64 64" style={style} className={className} aria-hidden>
    <circle cx="32" cy="32" r="13" fill={color} {...s} />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
      <path key={a} d="M32 6.5v8" transform={`rotate(${a} 32 32)`} {...s} fill="none" />
    ))}
    <path d="M27 31.5h.1M37 31.5h.1M27.5 36.5c2.6 2.4 6.4 2.4 9 0" {...s} fill="none" />
  </svg>
);

export const Squiggle = ({ size = 90, color = 'var(--tomato)', style, className }: P) => (
  <svg width={size} height={size * 0.3} viewBox="0 0 90 27" style={style} className={className} aria-hidden>
    <path d="M3 15c8-12 14-12 21 0s13 12 21 0 14-12 21 0 13 12 21 0" fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" />
  </svg>
);

/** 액자 속 크레용 피자 그림 오마주 */
export const Pizza = ({ size = 80, style, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 80 80" style={style} className={className} aria-hidden>
    <circle cx="40" cy="40" r="34" fill="#E9A15B" {...s} />
    <circle cx="40" cy="40" r="27" fill="var(--tomato)" stroke="none" />
    <circle cx="30" cy="31" r="5.5" fill="#FFF8EE" />
    <circle cx="50" cy="48" r="6.5" fill="#FFF8EE" />
    <circle cx="47" cy="28" r="3.5" fill="#FFF8EE" />
    <circle cx="31" cy="50" r="4" fill="#FFF8EE" />
    <path d="M38 38c3-3 7-3 9 0M26 40c2-2 5-2 6 1" stroke="var(--basil)" strokeWidth="3.5" strokeLinecap="round" fill="none" />
  </svg>
);

export const Ball = ({ size = 44, style, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={style} className={className} aria-hidden>
    <circle cx="24" cy="24" r="18" fill="#fff" {...s} />
    <path d="M24 16.5l7 5-2.7 8.2h-8.6L17 21.5z" fill="var(--ink)" stroke="none" />
    <path d="M24 16.5V7M31 21.5l9-2.5M28.3 29.7l5 7.6M19.7 29.7l-5 7.6M17 21.5l-9-2.5" {...s} strokeWidth={2.5} fill="none" />
  </svg>
);

export const Wave = ({ size = 90, color = 'var(--sky)', style, className }: P) => (
  <svg width={size} height={size * 0.45} viewBox="0 0 90 40" style={style} className={className} aria-hidden>
    <path d="M3 14c7-6 13-6 20 0s13 6 20 0 13-6 20 0 13 6 21 0" fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round" />
    <path d="M3 30c7-6 13-6 20 0s13 6 20 0 13-6 20 0 13 6 21 0" fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round" opacity=".6" />
  </svg>
);

export const Sparkle = ({ size = 28, color = 'var(--ink)', style, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 32 32" style={style} className={className} aria-hidden>
    <path d="M16 3c1 8 5 12 13 13-8 1-12 5-13 13-1-8-5-12-13-13 8-1 12-5 13-13z" fill={color} />
  </svg>
);

/** 빨간 줄무늬 빨대 */
export const Straw = ({ size = 70, style, className }: P) => (
  <svg width={size * 0.3} height={size} viewBox="0 0 21 70" style={style} className={className} aria-hidden>
    <defs>
      <pattern id="straw-stripes" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <rect width="10" height="10" fill="#fff" />
        <rect width="5" height="10" fill="var(--tomato)" />
      </pattern>
    </defs>
    <rect x="4" y="3" width="13" height="64" rx="6.5" fill="url(#straw-stripes)" {...s} strokeWidth={2.5} />
  </svg>
);

export const Underline = ({ color = 'var(--sun)' }: { color?: string }) => (
  <svg viewBox="0 0 200 14" preserveAspectRatio="none" style={{ position: 'absolute', left: -4, right: -4, bottom: -2, width: 'calc(100% + 8px)', height: 14, zIndex: -1 }} aria-hidden>
    <path d="M3 9c40-6 90-7 194-3" stroke={color} strokeWidth="10" strokeLinecap="round" fill="none" opacity=".85" />
  </svg>
);
