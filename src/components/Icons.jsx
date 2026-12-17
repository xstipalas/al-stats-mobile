import React from 'react';

export function HamburgerIcon({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <rect x="3" y="5" width="26" height="4.2" fill="currentColor" />
      <rect x="3" y="13.9" width="26" height="4.2" fill="currentColor" />
      <rect x="3" y="22.8" width="26" height="4.2" fill="currentColor" />
    </svg>
  );
}

export function HomeIcon({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="currentColor">
      <path d="M16 3L3 14.5h3.5V28h7.2v-7.5h4.6V28h7.2V14.5H29L16 3z" />
    </svg>
  );
}

export function EditBoxIcon({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 6H6a2 2 0 0 0-2 2v18a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2v-9" />
      <path d="M24.2 3.8a2.3 2.3 0 0 1 3.3 3.3L16 18.6l-4.6 1.3 1.3-4.6L24.2 3.8z" />
    </svg>
  );
}

export function MinusBarIcon({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="currentColor">
      <rect x="4" y="13.2" width="24" height="5.6" />
    </svg>
  );
}

export function CirclePlusIcon({ size = 62 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="4.5">
      <circle cx="32" cy="32" r="27" />
      <line x1="32" y1="16" x2="32" y2="48" strokeWidth="5.2" />
      <line x1="16" y1="32" x2="48" y2="32" strokeWidth="5.2" />
    </svg>
  );
}

export function CloseXIcon({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="square">
      <line x1="4" y1="4" x2="20" y2="20" />
      <line x1="20" y1="4" x2="4" y2="20" />
    </svg>
  );
}

export function UploadTrayIcon({ size = 76 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M32 40V14" />
      <polyline points="20 26 32 14 44 26" />
      <path d="M12 38v10a4 4 0 0 0 4 4h32a4 4 0 0 0 4-4V38" />
    </svg>
  );
}

export function BackChevronIcon({ size = 48 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="currentColor">
      <polygon points="34,6 24,6 10,24 24,42 34,42 20,24" />
    </svg>
  );
}

export function FallbackCarSvg() {
  return (
    <svg width="78" height="40" viewBox="0 0 90 44" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2.5">
      <path d="M8 30 L15 16 L34 11 L58 11 L74 18 L83 22 L83 31 L73 31" />
      <line x1="26" y1="31" x2="62" y2="31" />
      <circle cx="20" cy="31" r="6" />
      <circle cx="67" cy="31" r="6" />
    </svg>
  );
}
