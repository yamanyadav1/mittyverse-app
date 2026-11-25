import { Text, type TextProps } from 'react-native';

import { useAppTheme, type AppTheme } from '@/theme';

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
      style={[
        typography[variant],
        { color: color ?? (muted ? colors.textMuted : colors.text) },
        style,
      ]}
      {...rest}
    />
  );
}
