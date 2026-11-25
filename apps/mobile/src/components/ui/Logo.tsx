import { Image } from 'expo-image';
import { View } from 'react-native';

import { useAppTheme } from '@/theme';

import { AppText } from './AppText';

const LOGO = require('../../../assets/brand/logo.png');
const LOGO_WHITE = require('../../../assets/brand/logo-white.png');
/** Logo files are 2.9 : 1 (mountain mark + "MITTY VERSE" wordmark). */
const RATIO = 2.9;

interface LogoProps {
  /** Width of the logo image in points. */
  width?: number;
  /** White logo for dark / purple backgrounds. */
  light?: boolean;
  /** Shows "MAKERSPACE" under the logo. */
  tagline?: boolean;
}

/** Official Mittyverse logo from mittyverse.com. */
export function Logo({ width = 180, light, tagline = true }: LogoProps) {
  const { colors } = useAppTheme();
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Image
        source={light ? LOGO_WHITE : LOGO}
        style={{ width, height: width / RATIO }}
        contentFit="contain"
        accessibilityLabel="Mittyverse"
      />
      {tagline ? (
        <AppText
          variant="overline"
          color={light ? 'rgba(255,255,255,0.85)' : colors.text}
          style={{ letterSpacing: 4, fontSize: Math.max(10, width / 16) }}
        >
          Makerspace
        </AppText>
      ) : null}
    </View>
  );
}
