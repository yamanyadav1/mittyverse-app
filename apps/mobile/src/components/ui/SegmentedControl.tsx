import { Pressable, StyleSheet, View } from 'react-native';

import { HIT_TARGET, useAppTheme } from '@/theme';

import { AppText } from './AppText';

interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const { colors, radius } = useAppTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.wrap, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={[
              styles.item,
              { borderRadius: radius.md - 2 },
              active && { backgroundColor: colors.primary },
            ]}
          >
            <AppText variant="label" color={active ? colors.onPrimary : colors.primary}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', padding: 4 },
  item: { flex: 1, minHeight: HIT_TARGET - 4, alignItems: 'center', justifyContent: 'center' },
});
