import { colors } from './colors';
import { fonts, radius, shadow, spacing, typography } from './tokens';

export * from './tokens';
export { colors } from './colors';
export type { ColorPalette } from './colors';

const theme = { colors, spacing, radius, typography, fonts, shadow };

/** Single light theme: purple brand on a light grey page with white cards. */
export function useAppTheme() {
  return theme;
}

export type AppTheme = typeof theme;
