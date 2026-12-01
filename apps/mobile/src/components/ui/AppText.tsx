import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { resolveFont, useAppTheme, type AppTheme } from '@/theme';

type Variant = keyof AppTheme['typography'];

interface AppTextProps extends TextProps {
  variant?: Variant;
  muted?: boolean;
  color?: string;
}

export function AppText({ variant = 'body', muted = false, color, style, ...rest }: AppTextProps) {
  const { colors, typography } = useAppTheme();
  return (
    <Text
      style={resolveFont(
        StyleSheet.flatten([
          typography[variant],
          { color: color ?? (muted ? colors.textMuted : colors.text) },
          style,
        ]) as TextStyle,
      )}
      {...rest}
    />
  );
}
