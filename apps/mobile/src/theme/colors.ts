/**
 * Mittyverse brand palette, taken from the official logo on mittyverse.com:
 * mountain purple #522E90 and the coral star #F24C5E, on white.
 */
export const colors = {
  primary: '#522E90',
  primaryDark: '#2A1452',
  primaryPressed: '#42247A',
  primarySoft: '#EFEAF8',
  accent: '#8B5A96',
  star: '#F24C5E',

  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#F7F5FB',
  border: '#E8E3F1',

  text: '#15101F',
  textMuted: '#6B6480',
  onPrimary: '#FFFFFF',

  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  info: '#1D4ED8',
  infoSoft: '#DBEAFE',
} as const;

export type ColorPalette = typeof colors;
