import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, DatePickerModal } from '@/components/ui';
import { useLessons } from '@/features/lessons/lessons.api';
import { fonts, useAppTheme } from '@/theme';
import type { AttendanceStatus } from '@/types/models';
import { formatDate, toIsoDate } from '@/utils/format';

import { useHolidays, useMyAttendance } from './attendance.api';
import { ATTENDANCE_META } from './attendance.ui';

type IconName = ComponentProps<typeof Ionicons>['name'];
type Kind = AttendanceStatus | 'HOLIDAY';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Soft fills with dark numbers (Stitch design). */
const DAY_COLOR: Record<Kind, { bg: string; fg: string; dot: string; icon: IconName }> = {
  PRESENT: { bg: '#DCFCE7', fg: '#166534', dot: '#22C55E', icon: 'checkmark-circle-outline' },
  LATE: { bg: '#FEF3C7', fg: '#92400E', dot: '#F59E0B', icon: 'time-outline' },
  ABSENT: { bg: '#FFDAD6', fg: '#93000A', dot: '#BA1A1A', icon: 'close-circle-outline' },
  EXCUSED: { bg: '#DBEAFE', fg: '#1D4ED8', dot: '#1D4ED8', icon: 'information-circle-outline' },
  HOLIDAY: { bg: '#E2E2E2', fg: '#4A4451', dot: '#CCC3D3', icon: 'sunny-outline' },
};

const LEGEND: { key: Kind; label: string }[] = [
  { key: 'PRESENT', label: 'Present' },
  { key: 'LATE', label: 'Late' },
  { key: 'ABSENT', label: 'Absent' },
  { key: 'HOLIDAY', label: 'Holiday' },
];

function monthRange(year: number, month: number) {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  return { from: toIsoDate(first), to: toIsoDate(last), first, daysInMonth: last.getDate() };
}

/** Percentage ring in quarter steps (no SVG needed). */
function Ring({ pct }: { pct: number }) {
  const { colors } = useAppTheme();
  const quarters = Math.round(pct / 25);
  const on = (n: number) => (quarters >= n ? colors.primary : colors.primarySoft);
  return (
    <View
      style={[
        styles.ring,
        {
          borderTopColor: on(1),
          borderRightColor: on(2),
          borderBottomColor: on(3),
          borderLeftColor: on(4),
        },
      ]}
    />
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
  tint,
  valueColor,
  ring,
}: {
  label: string;
  value: string;
  hint: string;
  icon?: IconName;
  tint?: { bg: string; fg: string };
  valueColor?: string;
  ring?: number;
}) {
  const { colors, radius, spacing, shadow } = useAppTheme();
  return (
    <View
      style={[
        styles.stat,
        { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md },
        shadow.card,
      ]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="caption" muted style={{ fontWeight: '600' }}>
          {label}
        </AppText>
        <AppText
          color={valueColor ?? colors.text}
          style={{ fontFamily: fonts.display, fontSize: 24, lineHeight: 32 }}
        >
          {value}
        </AppText>
        <AppText variant="caption" muted numberOfLines={1}>
          {hint}
        </AppText>
      </View>
      {ring !== undefined ? (
        <Ring pct={ring} />
      ) : icon && tint ? (
        <View style={[styles.statIcon, { backgroundColor: tint.bg }]}>
          <Ionicons name={icon} size={20} color={tint.fg} />
        </View>
      ) : null}
    </View>
  );
}

/**
 * Attendance tab (Stitch design): the month's numbers, a month calendar coloured by
 * attendance, and the chosen day's class. Arrows change only the month shown; tap the
 * month name to jump to any date.
 */
export function AttendanceCalendar() {
  const { colors, spacing, radius, shadow } = useAppTheme();
  const today = new Date();
  const todayIso = toIsoDate(today);
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [selected, setSelected] = useState<string | null>(todayIso);
  const [picking, setPicking] = useState(false);
  const { from, to, first, daysInMonth } = monthRange(cursor.year, cursor.month);
  const attendance = useMyAttendance(from, to);
  const holidays = useHolidays(from, to);
  const lessons = useLessons();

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

  const cells: (number | null)[] = [
    ...Array<null>(first.getDay()).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);

  // Arrows move the month only; the chosen day is kept (shown again when its month is).
  const move = (delta: number) =>
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  const jumpTo = (iso: string) => {
    const d = new Date(`${iso}T12:00:00`);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
    setSelected(iso);
  };

  const isCurrentMonth = cursor.year === today.getFullYear() && cursor.month === today.getMonth();
  const s = attendance.data?.summary;
  const monthLabel = first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const inView = selected?.startsWith(from.slice(0, 7)) ? selected : null;
  const info = inView ? byDay.get(inView) : undefined;
  const kind: Kind | undefined = info?.status ?? (info?.holiday ? 'HOLIDAY' : undefined);
  const lesson = inView ? lessons.data?.find((l) => l.date.slice(0, 10) === inView) : undefined;
  const palette = kind ? DAY_COLOR[kind] : null;

  const arrow = (dir: -1 | 1) => {
    const disabled = dir === 1 && isCurrentMonth;
    return (
      <Pressable
        onPress={() => move(dir)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={dir === -1 ? 'Previous month' : 'Next month'}
        style={[styles.arrow, { backgroundColor: colors.surfaceAlt, opacity: disabled ? 0.35 : 1 }]}
      >
        <Ionicons
          name={dir === -1 ? 'chevron-back' : 'chevron-forward'}
          size={22}
          color={colors.text}
        />
      </Pressable>
    );
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={styles.statGrid}>
        <StatCard
          label="Attendance"
          value={s && s.total ? `${s.percentage}%` : '–'}
          hint={
            !s || !s.total ? 'No classes yet' : s.percentage >= 75 ? 'On track' : 'Needs attention'
          }
          valueColor={colors.primary}
          ring={s?.percentage ?? 0}
        />
        <StatCard
          label="Present"
          value={String(s?.present ?? 0)}
          hint="Classes attended"
          icon="checkmark-circle-outline"
          tint={DAY_COLOR.PRESENT}
        />
        <StatCard
          label="Late"
          value={String(s?.late ?? 0)}
          hint="Arrived late"
          icon="time-outline"
          tint={DAY_COLOR.LATE}
        />
        <StatCard
          label="Absent"
          value={String(s?.absent ?? 0)}
          hint="Missed class"
          icon="close-circle-outline"
          tint={DAY_COLOR.ABSENT}
        />
      </View>

      <View
        style={[
          {
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            padding: spacing.md,
            gap: spacing.md,
          },
          shadow.card,
        ]}
      >
        <View style={styles.header}>
          {arrow(-1)}
          <Pressable
            onPress={() => setPicking(true)}
            accessibilityRole="button"
            accessibilityLabel={`${monthLabel}, pick a date`}
            style={[styles.monthBtn, { gap: 4 }]}
          >
            <AppText variant="heading">{monthLabel}</AppText>
            <Ionicons name="calendar-outline" size={16} color={colors.primary} />
          </Pressable>
          {arrow(1)}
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
            const dayInfo = byDay.get(iso);
            const dayKind = dayInfo?.status ?? (dayInfo?.holiday ? 'HOLIDAY' : undefined);
            const p = dayKind ? DAY_COLOR[dayKind] : null;
            const isToday = iso === todayIso;
            const isSelected = iso === inView;
            return (
              <Pressable
                key={iso}
                onPress={() => setSelected(iso)}
                style={styles.cell}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${formatDate(`${iso}T00:00:00Z`)}${dayKind ? `, ${dayKind.toLowerCase()}` : ''}`}
              >
                <View
                  style={[
                    styles.day,
                    { borderRadius: radius.md },
                    p && { backgroundColor: p.bg },
                    (isSelected || (isToday && !p)) && {
                      borderWidth: 2,
                      borderColor: isSelected ? colors.primary : colors.outline,
                    },
                  ]}
                >
                  <AppText variant="label" color={p?.fg ?? colors.text} style={{ fontSize: 14 }}>
                    {day}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View
          style={[styles.legend, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md }]}
        >
          {LEGEND.map((l) => (
            <View key={l.key} style={[styles.legendItem, { gap: 6 }]}>
              <View style={[styles.legendDot, { backgroundColor: DAY_COLOR[l.key].dot }]} />
              <AppText variant="caption" muted>
                {l.label}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      {/* The chosen day */}
      <Pressable
        disabled={!lesson}
        onPress={() =>
          lesson && router.push({ pathname: '/lessons/[id]', params: { id: lesson.id } })
        }
        accessibilityRole={lesson ? 'button' : undefined}
        style={[
          styles.detail,
          {
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            padding: spacing.md,
            gap: spacing.md,
          },
          shadow.card,
        ]}
      >
        <View
          style={[
            styles.detailIcon,
            { borderRadius: radius.lg, backgroundColor: palette?.bg ?? colors.surfaceAlt },
          ]}
        >
          <Ionicons
            name={palette?.icon ?? 'calendar-clear-outline'}
            size={22}
            color={palette?.fg ?? colors.textMuted}
          />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <AppText variant="caption" muted style={{ fontWeight: '600' }}>
            {inView ? formatDate(`${inView}T00:00:00Z`, { weekday: 'long' }) : 'Pick a day'}
          </AppText>
          <AppText variant="label" numberOfLines={1} style={{ fontSize: 16 }}>
            {lesson?.title ??
              (info?.holiday
                ? `Holiday · ${info.holiday}`
                : inView
                  ? 'No class record'
                  : 'Tap a date in the calendar')}
          </AppText>
          {inView ? (
            <AppText variant="caption" muted numberOfLines={2}>
              {[
                info?.status
                  ? ATTENDANCE_META[info.status].label
                  : info?.holiday
                    ? null
                    : 'Not marked',
                info?.note,
              ]
                .filter(Boolean)
                .join(' · ')}
            </AppText>
          ) : null}
        </View>
        {lesson ? <Ionicons name="chevron-forward" size={18} color={colors.textMuted} /> : null}
      </Pressable>

      <DatePickerModal
        visible={picking}
        value={selected ?? todayIso}
        max={todayIso}
        onSelect={jumpTo}
        onClose={() => setPicking(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 104,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 5,
    transform: [{ rotate: '45deg' }],
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, minHeight: 44 },
  week: { flexDirection: 'row' },
  weekday: { width: `${100 / 7}%`, textAlign: 'center', fontWeight: '500' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    maxHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    width: '88%',
    height: '88%',
    maxWidth: 48,
    maxHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  detail: { flexDirection: 'row', alignItems: 'center' },
  detailIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
