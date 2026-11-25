import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { HIT_TARGET, useAppTheme } from '@/theme';

import { AppText } from './AppText';

interface ChoiceChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: ComponentProps<typeof Ionicons>['name'];
}

/** Big, thumb-friendly selectable chip (multi- or single-select lists). */
export function ChoiceChip({ label, selected, onPress, icon }: ChoiceChipProps) {
  const { colors, radius } = useAppTheme();
  const fg = selected ? colors.onPrimary : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.chip,
        {
          borderRadius: radius.pill,
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected
            ? colors.primary
            : pressed
              ? colors.primarySoft
              : colors.surface,
        },
      ]}
    >
      {icon ? <Ionicons name={icon} size={18} color={selected ? fg : colors.primary} /> : null}
      <AppText variant="label" color={fg}>
        {label}
      </AppText>
      {selected ? <Ionicons name="close" size={16} color={fg} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: HIT_TARGET - 4,
    paddingHorizontal: 16,
    borderWidth: 1.5,
  },
});
