import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/theme';
import { toIsoDate } from '@/utils/format';

import { AppText } from './AppText';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface DatePickerModalProps {
  visible: boolean;
  /** YYYY-MM-DD currently chosen (opens on its month). */
  value: string;
  /** Latest date that can be picked (YYYY-MM-DD), e.g. today. */
  max?: string;
  onSelect: (iso: string) => void;
  onClose: () => void;
  title?: string;
}

function Arrow({
  icon,
  onPress,
  disabled,
  a11y,
}: {
  icon: 'chevron-back' | 'chevron-forward' | 'play-back' | 'play-forward';
  onPress: () => void;
  disabled?: boolean;
  a11y: string;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={[styles.arrow, { backgroundColor: colors.surfaceAlt, opacity: disabled ? 0.35 : 1 }]}
    >
      <Ionicons name={icon} size={icon.startsWith('play') ? 14 : 18} color={colors.text} />
    </Pressable>
  );
}

/** Pick any date: month and year arrows, tap a day. */
export function DatePickerModal({
  visible,
  value,
  max,
  onSelect,
  onClose,
  title = 'Pick a date',
}: DatePickerModalProps) {
  const { colors, radius, spacing, shadow } = useAppTheme();
  const start = new Date(`${value}T12:00:00`);
  const [cursor, setCursor] = useState({ year: start.getFullYear(), month: start.getMonth() });
  const [lastValue, setLastValue] = useState(value);
  // Re-open on the chosen date's month.
  if (value !== lastValue) {
    setLastValue(value);
    setCursor({ year: start.getFullYear(), month: start.getMonth() });
  }

  const first = new Date(cursor.year, cursor.month, 1);
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array<null>(first.getDay()).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);

  const shift = (months: number) =>
    setCursor((c) => {
      const d = new Date(c.year, c.month + months, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  const maxMonth = max ? max.slice(0, 7) : null;
  const thisMonth = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;
  const atMax = !!maxMonth && thisMonth >= maxMonth;
  const label = first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <Pressable
          onPress={() => undefined}
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md },
            shadow.raised,
          ]}
        >
          <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
            {title}
          </AppText>
          <View style={[styles.row, { gap: 6 }]}>
            <Arrow icon="play-back" a11y="Previous year" onPress={() => shift(-12)} />
            <Arrow icon="chevron-back" a11y="Previous month" onPress={() => shift(-1)} />
            <AppText variant="label" style={{ flex: 1, textAlign: 'center', fontSize: 16 }}>
              {label}
            </AppText>
            <Arrow
              icon="chevron-forward"
              a11y="Next month"
              onPress={() => shift(1)}
              disabled={atMax}
            />
            <Arrow
              icon="play-forward"
              a11y="Next year"
              onPress={() => shift(12)}
              disabled={!!maxMonth && `${cursor.year + 1}-01` > maxMonth}
            />
          </View>
          <View style={[styles.row, { marginTop: spacing.md }]}>
            {WEEKDAYS.map((d) => (
              <AppText key={d} variant="caption" muted style={styles.weekday}>
                {d}
              </AppText>
            ))}
          </View>
          <View style={styles.grid}>
            {cells.map((day, i) => {
              if (!day) return <View key={`e${i}`} style={styles.cell} />;
              const iso = toIsoDate(new Date(cursor.year, cursor.month, day));
              const disabled = !!max && iso > max;
              const on = iso === value;
              return (
                <Pressable
                  key={iso}
                  disabled={disabled}
                  onPress={() => {
                    onSelect(iso);
                    onClose();
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on, disabled }}
                  accessibilityLabel={iso}
                  style={styles.cell}
                >
                  <View
                    style={[
                      styles.day,
                      { borderRadius: radius.md, opacity: disabled ? 0.3 : 1 },
                      on && { backgroundColor: colors.primary },
                    ]}
                  >
                    <AppText variant="label" color={on ? colors.onPrimary : colors.text}>
                      {day}
                    </AppText>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            style={[styles.cancel, { borderRadius: radius.md }]}
          >
            <AppText variant="label" color={colors.primary}>
              Cancel
            </AppText>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(26,28,28,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: { width: '100%', maxWidth: 380 },
  row: { flexDirection: 'row', alignItems: 'center' },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekday: { width: `${100 / 7}%`, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  day: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  cancel: { alignItems: 'center', justifyContent: 'center', minHeight: 44, marginTop: 8 },
});
