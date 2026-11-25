/**
 * Mittyverse brand palette: purple + white.
 * Editorial feel: lots of white space, serif headlines, and purple as the
 * single signature accent (highlighted cards, section bars, active tabs).
 * Update these values if the brand team shares exact hex codes.
 */
export const colors = {
  primary: '#5B21B6',
  primaryDark: '#3B0F7A',
  primaryPressed: '#4C1D95',
  primarySoft: '#EFE9FB',
  accent: '#8B5CF6',

  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#F7F4FD',
  border: '#E7E2F3',

  text: '#15101F',
  textMuted: '#6B6480',
  onPrimary: '#FFFFFF',

  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  info: '#1D4ED8',
  infoSoft: '#DBEAFE',
} as const;

export type ColorPalette = typeof colors;
