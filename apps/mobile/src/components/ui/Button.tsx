import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { HIT_TARGET, useAppTheme } from '@/theme';

type Variant = 'primary' | 'outline' | 'ghost' | 'danger';

interface ButtonProps extends Omit<PressableProps, 'children'> {
  title: string;
  variant?: Variant;
  icon?: ComponentProps<typeof Ionicons>['name'];
  /** Icon after the label, e.g. an arrow on "Next". */
  iconRight?: ComponentProps<typeof Ionicons>['name'];
  loading?: boolean;
  size?: 'md' | 'lg';
}

export function Button({
  title,
  variant = 'primary',
  icon,
  iconRight,
  loading,
  disabled,
  size = 'md',
  style,
  ...rest
}: ButtonProps) {
  const { colors, radius, spacing, shadow } = useAppTheme();
  const isDisabled = disabled || loading;

  const palette = {
    primary: {
      bg: colors.primary,
      pressed: colors.primaryPressed,
      fg: colors.onPrimary,
      border: colors.primary,
    },
    outline: {
      bg: colors.surface,
      pressed: colors.primarySoft,
      fg: colors.primary,
      border: colors.primary,
    },
    ghost: {
      bg: 'transparent',
      pressed: colors.primarySoft,
      fg: colors.primary,
      border: 'transparent',
    },
    danger: {
      bg: colors.surface,
      pressed: colors.dangerSoft,
      fg: colors.danger,
      border: colors.danger,
    },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      style={(state) => [
        styles.base,
        {
          minHeight: size === 'lg' ? 52 : HIT_TARGET,
          borderRadius: radius.md,
          paddingHorizontal: spacing.lg,
          gap: spacing.sm,
          backgroundColor: state.pressed ? palette.pressed : palette.bg,
          borderColor: palette.border,
          opacity: isDisabled ? 0.55 : 1,
        },
        variant === 'primary' && !isDisabled ? shadow.card : null,
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={20} color={palette.fg} /> : null}
          <Text style={[styles.label, { color: palette.fg, fontSize: size === 'lg' ? 16 : 14 }]}>
            {title}
          </Text>
          {iconRight ? <Ionicons name={iconRight} size={20} color={palette.fg} /> : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  label: { fontFamily: 'PlusJakartaSans_700Bold', letterSpacing: 0.1 },
});
