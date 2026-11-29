import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, TextField } from '@/components/ui';
import { useAppTheme } from '@/theme';
import { maskTime } from '@/utils/maskInput';

export type Meridiem = 'AM' | 'PM';

export interface ClockTime {
  /** What the mentor typed, "4:30" or "04:30". */
  text: string;
  period: Meridiem;
}

/** 12-hour time -> 24-hour { hours, minutes }; undefined when empty, null when invalid. */
export function to24Hour({ text, period }: ClockTime) {
  if (!text.trim()) return undefined;
  const m = /^(\d{1,2})(?::(\d{2}))?$/.exec(text.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  if (h < 1 || h > 12 || min > 59) return null;
  return { hours: (h % 12) + (period === 'PM' ? 12 : 0), minutes: min };
}

interface TimeFieldProps {
  label: string;
  value: ClockTime;
  onChange: (value: ClockTime) => void;
  error?: string;
}

/** "Starts at 04:30 [AM|PM]": number keypad only, 12-hour clock. */
export function TimeField({ label, value, onChange, error }: TimeFieldProps) {
  const { colors, radius } = useAppTheme();
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <TextField
            label={label}
            icon="time-outline"
            placeholder="04:00"
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={5}
            value={value.text}
            onChangeText={(t) => onChange({ ...value, text: maskTime(t, value.text) })}
          />
        </View>
        <View
          style={[styles.toggle, { borderColor: colors.border, borderRadius: radius.md }]}
          accessibilityRole="radiogroup"
          accessibilityLabel={`${label} AM or PM`}
        >
          {(['AM', 'PM'] as const).map((p) => {
            const on = value.period === p;
            return (
              <Pressable
                key={p}
                onPress={() => onChange({ ...value, period: p })}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={[
                  styles.option,
                  {
                    borderRadius: radius.md - 2,
                    backgroundColor: on ? colors.primary : 'transparent',
                  },
                ]}
              >
                <AppText variant="label" color={on ? colors.onPrimary : colors.text}>
                  {p}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  toggle: { flexDirection: 'row', borderWidth: 1, padding: 3, height: 52, marginBottom: 0 },
  option: { minWidth: 52, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
});
