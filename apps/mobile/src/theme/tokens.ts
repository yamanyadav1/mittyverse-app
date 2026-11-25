import { Platform } from 'react-native';

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

/** Editorial serif for headlines, system sans for body copy. */
export const fonts = {
  display: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' }),
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'system-ui, sans-serif' }),
};

export const typography = {
  /** Big serif headline (welcome + onboarding), like the editorial mockups. */
  hero: { fontFamily: fonts.display, fontSize: 40, lineHeight: 44, fontWeight: '700' },
  display: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36, fontWeight: '700' },
  title: { fontFamily: fonts.body, fontSize: 24, lineHeight: 30, fontWeight: '800' },
  heading: { fontFamily: fonts.body, fontSize: 18, lineHeight: 24, fontWeight: '700' },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, fontWeight: '400' },
  label: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, fontWeight: '600' },
  caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, fontWeight: '400' },
  overline: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
} as const;

/** Minimum comfortable touch target (Apple HIG 44pt, Material 48dp). */
export const HIT_TARGET = 48;
/** Width at which we treat the device as a tablet / large screen. */
export const TABLET_BREAKPOINT = 768;
/** Content never stretches wider than this on tablets and web. */
export const MAX_CONTENT_WIDTH = 960;
