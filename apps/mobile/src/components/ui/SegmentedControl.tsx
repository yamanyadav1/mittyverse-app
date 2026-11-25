import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { HIT_TARGET, useAppTheme } from '@/theme';

import { AppText } from './AppText';

interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string; icon?: ComponentProps<typeof Ionicons>['name'] }[];
  value: T;
  onChange: (value: T) => void;
}

/** Pill switch: the active option is filled purple (Student / Mentor, My Work / Makerspace). */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const { colors, radius } = useAppTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.wrap,
        { backgroundColor: colors.surfaceAlt, borderColor: colors.border, borderRadius: radius.md },
      ]}
    >
      {options.map((o) => {
        const active = o.value === value;
        const fg = active ? colors.onPrimary : colors.text;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={[
              styles.item,
              { borderRadius: radius.md - 3 },
              active && { backgroundColor: colors.primary },
            ]}
          >
            {o.icon ? <Ionicons name={o.icon} size={18} color={fg} /> : null}
            <AppText variant="label" color={fg}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', padding: 4, borderWidth: 1 },
  item: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    minHeight: HIT_TARGET - 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
