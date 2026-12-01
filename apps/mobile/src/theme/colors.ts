/**
 * Mittyverse brand palette, taken from the official logo on mittyverse.com:
 * mountain purple #522E90 and the coral star #F24C5E. Neutrals follow the Stitch
 * redesign: light grey page (#F9F9F9) with white cards.
 */
export const colors = {
  primary: '#522E90',
  primaryDark: '#2A1452',
  primaryPressed: '#42247A',
  primarySoft: '#EFE6FC',
  accent: '#8B5A96',
  star: '#F24C5E',

  background: '#F9F9F9',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F3F4',
  border: '#E9E5EF',
  /** Input outlines: a touch stronger than card borders. */
  outline: '#D6CEDE',

  text: '#1A1C1C',
  textMuted: '#4A4451',
  onPrimary: '#FFFFFF',

  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#BA1A1A',
  dangerSoft: '#FFDAD6',
  info: '#1D4ED8',
  infoSoft: '#DBEAFE',
} as const;

export type ColorPalette = typeof colors;
