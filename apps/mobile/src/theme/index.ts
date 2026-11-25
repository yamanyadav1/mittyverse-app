import { colors } from './colors';
import { fonts, radius, spacing, typography } from './tokens';

export * from './tokens';
export { colors } from './colors';
export type { ColorPalette } from './colors';

const theme = { colors, spacing, radius, typography, fonts };

/** Single light theme: the brand is purple on white. */
export function useAppTheme() {
  return theme;
}

export type AppTheme = typeof theme;
