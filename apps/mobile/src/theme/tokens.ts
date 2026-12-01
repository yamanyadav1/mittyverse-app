import { Platform, type TextStyle } from 'react-native';

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

/** Buttons and inputs 8, cards 12 (Stitch design). */
export const radius = { sm: 6, md: 8, lg: 12, pill: 999 } as const;

/** Merriweather for headlines, Plus Jakarta Sans for everything else. */
export const fonts = {
  display: 'Merriweather_700Bold',
  body: 'PlusJakartaSans_400Regular',
};

/** Each weight of the sans is its own font file; fontWeight alone can't pick it on Android. */
const BODY_WEIGHTS: Record<string, string> = {
  normal: 'PlusJakartaSans_400Regular',
  '100': 'PlusJakartaSans_400Regular',
  '200': 'PlusJakartaSans_400Regular',
  '300': 'PlusJakartaSans_400Regular',
  '400': 'PlusJakartaSans_400Regular',
  '500': 'PlusJakartaSans_500Medium',
  '600': 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  '700': 'PlusJakartaSans_700Bold',
  '800': 'PlusJakartaSans_800ExtraBold',
  '900': 'PlusJakartaSans_800ExtraBold',
};

/**
 * Turns `fontWeight` (+ family) into the right font file, so bold text uses the
 * real bold face instead of a synthetic one. Other fonts are left alone.
 */
export function resolveFont(style: TextStyle | null | undefined): TextStyle {
  if (!style) return {};
  const family = style.fontFamily ?? fonts.body;
  const weight = String(style.fontWeight ?? '400');
  if (family === fonts.display || family.startsWith('Merriweather')) {
    const black = weight === '900' || weight === '800';
    return {
      ...style,
      fontFamily: black ? 'Merriweather_900Black' : 'Merriweather_700Bold',
      fontWeight: 'normal',
    };
  }
  if (family.startsWith('PlusJakartaSans')) {
    return { ...style, fontFamily: BODY_WEIGHTS[weight] ?? family, fontWeight: 'normal' };
  }
  return style;
}

export const typography = {
  /** Big serif headline (welcome + onboarding). */
  hero: { fontFamily: fonts.display, fontSize: 36, lineHeight: 44, fontWeight: '700' },
  display: { fontFamily: fonts.display, fontSize: 28, lineHeight: 36, fontWeight: '700' },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 32, fontWeight: '700' },
  heading: { fontFamily: fonts.display, fontSize: 20, lineHeight: 28, fontWeight: '700' },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, fontWeight: '400' },
  label: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18, fontWeight: '400' },
  overline: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
} as const;

/** Soft card shadow used instead of borders (Stitch design). */
export const shadow = {
  card: Platform.select({
    web: { boxShadow: '0 1px 3px rgba(26,28,28,0.08), 0 1px 2px rgba(26,28,28,0.04)' },
    default: {
      shadowColor: '#1A1C1C',
      shadowOpacity: 0.07,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
  }),
  raised: Platform.select({
    web: { boxShadow: '0 4px 12px rgba(26,28,28,0.10)' },
    default: {
      shadowColor: '#1A1C1C',
      shadowOpacity: 0.1,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 4,
    },
  }),
} as const;

/** White card on the grey page: soft shadow, no visible outline (spread first in a style). */
export const surfaceCard = {
  backgroundColor: '#FFFFFF',
  borderColor: 'transparent',
  ...shadow.card,
};

/** Minimum comfortable touch target (Apple HIG 44pt, Material 48dp). */
export const HIT_TARGET = 48;
/** Width at which we treat the device as a tablet / large screen. */
export const TABLET_BREAKPOINT = 768;
/** Content never stretches wider than this on tablets and web. */
export const MAX_CONTENT_WIDTH = 960;
