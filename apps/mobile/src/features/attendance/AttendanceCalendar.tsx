import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Card, Chip } from '@/components/ui';
import { HIT_TARGET, colors, useAppTheme } from '@/theme';
import type { AttendanceStatus } from '@/types/models';
import { formatDate, toIsoDate } from '@/utils/format';

import { useHolidays, useMyAttendance } from './attendance.api';
import { ATTENDANCE_META } from './attendance.ui';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Soft fills with dark numbers, like the mockup; the legend dot uses the strong colour. */
const DAY_COLOR: Record<AttendanceStatus | 'HOLIDAY', { bg: string; fg: string; dot: string }> = {
  PRESENT: { bg: '#D7F5DF', fg: '#14532D', dot: '#4ADE80' },
  LATE: { bg: '#FEF3C7', fg: '#78350F', dot: '#FACC15' },
  ABSENT: { bg: '#FEE2E2', fg: '#7F1D1D', dot: '#F87171' },
  EXCUSED: { bg: colors.infoSoft, fg: colors.info, dot: colors.info },
  HOLIDAY: { bg: '#E9DDFB', fg: colors.primary, dot: '#C4B5FD' },
};

const LEGEND: { key: keyof typeof DAY_COLOR; label: string }[] = [
  { key: 'PRESENT', label: 'Present' },
  { key: 'ABSENT', label: 'Absent' },
  { key: 'LATE', label: 'Late' },
  { key: 'HOLIDAY', label: 'Holiday' },
];

function monthRange(year: number, month: number) {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  return { from: toIsoDate(first), to: toIsoDate(last), first, daysInMonth: last.getDate() };
}

/** Month calendar: each day coloured by attendance, holidays marked, tap a day for details. */
export function AttendanceCalendar() {
  const { spacing, radius } = useAppTheme();
  const today = new Date();
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const { from, to, first, daysInMonth } = monthRange(cursor.year, cursor.month);
  const attendance = useMyAttendance(from, to);
  const holidays = useHolidays(from, to);
  const [selected, setSelected] = useState<string>(toIsoDate(today));

  const byDay = useMemo(() => {
    const map = new Map<
      string,
      { status?: AttendanceStatus; note?: string | null; holiday?: string }
    >();
    attendance.data?.records.forEach((r) =>
      map.set(r.date.slice(0, 10), { status: r.status, note: r.note }),
    );
    holidays.data?.forEach((h) => {
      const key = h.date.slice(0, 10);
      map.set(key, { ...map.get(key), holiday: h.name });
    });
    return map;
  }, [attendance.data, holidays.data]);

  const leading = (first.getDay() + 6) % 7; // Monday-first grid
  const cells: (number | null)[] = [
    ...Array<null>(leading).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);

  const move = (delta: number) =>
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });

  const isCurrentMonth = cursor.year === today.getFullYear() && cursor.month === today.getMonth();
  const summary = attendance.data?.summary;
  const selectedInfo = byDay.get(selected);
  const monthLabel = first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <View style={{ gap: spacing.md }}>
      <Card style={{ gap: spacing.md }}>
        <View style={styles.header}>
          <Pressable
            onPress={() => move(-1)}
            style={styles.arrow}
            accessibilityLabel="Previous month"
          >
            <Ionicons name="chevron-back" size={22} color={colors.primary} />
          </Pressable>
          <AppText variant="heading" style={{ flex: 1, textAlign: 'center', fontSize: 17 }}>
            {monthLabel}
          </AppText>
          <Pressable
            onPress={() => move(1)}
            disabled={isCurrentMonth}
            style={[styles.arrow, isCurrentMonth && { opacity: 0.3 }]}
            accessibilityLabel="Next month"
          >
            <Ionicons name="chevron-forward" size={22} color={colors.primary} />
          </Pressable>
        </View>

        <View style={styles.week}>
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
            const info = byDay.get(iso);
            const kind = info?.status ?? (info?.holiday ? 'HOLIDAY' : undefined);
            const palette = kind ? DAY_COLOR[kind] : null;
            const isToday = iso === toIsoDate(today);
            const isSelected = iso === selected;
            return (
              <Pressable
                key={iso}
                onPress={() => setSelected(iso)}
                style={styles.cell}
                accessibilityLabel={`${formatDate(`${iso}T00:00:00Z`)}${kind ? `, ${kind.toLowerCase()}` : ''}`}
              >
                <View
                  style={[
                    styles.day,
                    { borderRadius: radius.pill },
                    palette && { backgroundColor: palette.bg },
                    isToday && !palette && { backgroundColor: '#FED7AA' },
                    isSelected && { borderWidth: 2, borderColor: colors.primary },
                  ]}
                >
                  <AppText
                    variant="label"
                    color={palette?.fg ?? colors.text}
                    style={{ fontSize: 14 }}
                  >
                    {day}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.legend, { gap: spacing.md }]}>
          {LEGEND.map((l) => (
            <View key={l.key} style={[styles.legendItem, { gap: 6 }]}>
              <View style={[styles.legendDot, { backgroundColor: DAY_COLOR[l.key].dot }]} />
              <AppText variant="caption">{l.label}</AppText>
            </View>
          ))}
        </View>
      </Card>

      {/* Selected day details */}
      <Card style={{ gap: spacing.xs }}>
        <AppText variant="label">
          {formatDate(`${selected}T00:00:00Z`, { weekday: 'long' })}
        </AppText>
        {selectedInfo?.holiday ? (
          <Chip icon="sunny" tone="primary" label={`Holiday · ${selectedInfo.holiday}`} />
        ) : null}
        {selectedInfo?.status ? <Chip {...ATTENDANCE_META[selectedInfo.status]} /> : null}
        {!selectedInfo ? <AppText muted>No record for this day.</AppText> : null}
        {selectedInfo?.note ? <AppText muted>{selectedInfo.note}</AppText> : null}
      </Card>

      {summary ? (
        <View style={{ gap: spacing.sm }}>
          <AppText variant="label">{monthLabel}</AppText>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {[
              { label: 'Present', value: summary.present, color: '#16A34A', bg: '#DCFCE7' },
              { label: 'Absent', value: summary.absent, color: '#DC2626', bg: '#FEE2E2' },
              { label: 'Late', value: summary.late, color: '#B45309', bg: '#FEF3C7' },
              {
                label: 'Holidays',
                value: holidays.data?.length ?? 0,
                color: colors.primary,
                bg: colors.primarySoft,
              },
            ].map((t) => (
              <View
                key={t.label}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderRadius: radius.md,
                  backgroundColor: t.bg,
                }}
              >
                <AppText variant="heading" color={t.color} style={{ fontSize: 20 }}>
                  {t.value}
                </AppText>
                <AppText variant="caption" color={t.color}>
                  {t.label}
                </AppText>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  arrow: { width: HIT_TARGET, height: HIT_TARGET, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  weekday: { width: `${100 / 7}%`, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    maxHeight: 64,
  },
  day: {
    width: '82%',
    height: '82%',
    maxWidth: 48,
    maxHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
});
