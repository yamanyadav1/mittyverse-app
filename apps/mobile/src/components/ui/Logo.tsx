import { Image } from 'expo-image';
import { View } from 'react-native';

const MARK = require('../../../assets/brand/mark.png');
const MARK_WHITE = require('../../../assets/brand/mark-white.png');
const WORDMARK = require('../../../assets/brand/wordmark.png');
const WORDMARK_WHITE = require('../../../assets/brand/wordmark-white.png');

/** Mountain mark is 356 x 283; the one-line "MITTYVERSE" wordmark is 853 x 91. */
const MARK_RATIO = 356 / 283;
const WORDMARK_RATIO = 853 / 91;
/** Mark width relative to the wordmark. */
const MARK_SCALE = 0.42;

interface LogoProps {
  /** Width of the "MITTYVERSE" wordmark in points; the mark sits centred above it. */
  width?: number;
  /** White logo for dark / purple backgrounds. */
  light?: boolean;
}

/** Official Mittyverse logo: the mountain mark with "MITTYVERSE" underneath. */
export function Logo({ width = 180, light }: LogoProps) {
  const markWidth = width * MARK_SCALE;
  return (
    <View
      style={{ alignItems: 'center', gap: width * 0.045 }}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Mittyverse"
    >
      <Image
        source={light ? MARK_WHITE : MARK}
        style={{ width: markWidth, height: markWidth / MARK_RATIO }}
        contentFit="contain"
      />
      <Image
        source={light ? WORDMARK_WHITE : WORDMARK}
        style={{ width, height: width / WORDMARK_RATIO }}
        contentFit="contain"
      />
    </View>
  );
}
