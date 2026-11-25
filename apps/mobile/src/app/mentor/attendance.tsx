import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Button,
  Chip,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
} from '@/components/ui';
import { useDailyAttendance, useMarkAttendance } from '@/features/attendance/attendance.api';
import { ATTENDANCE_META, STATUS_CYCLE } from '@/features/attendance/attendance.ui';
import { HolidayToggle } from '@/features/attendance/HolidayToggle';
import { HIT_TARGET, useAppTheme } from '@/theme';
import type { AttendanceStatus } from '@/types/models';
import { formatDate, shiftDate, toIsoDate } from '@/utils/format';

/**
 * Fewest taps possible: "All present" with one tap, then tap only the
 * exceptions (each tap cycles Present -> Absent -> Late -> Excused), then Save.
 */
export default function MentorAttendance() {
  const { colors, spacing, radius } = useAppTheme();
  const todayIso = toIsoDate(new Date());
  const [date, setDate] = useState(todayIso);
  const q = useDailyAttendance(date);
  const mark = useMarkAttendance();
  // Only the mentor's unsaved changes, per day. Effective state = server data + edits.
  const [edits, setEdits] = useState<Record<string, Record<string, AttendanceStatus>>>({});

  const rows = useMemo(() => q.data ?? [], [q.data]);
  const draft = useMemo(() => {
    const merged: Record<string, AttendanceStatus> = {};
    rows.forEach((r) => {
      if (r.status) merged[r.id] = r.status;
    });
    return { ...merged, ...edits[date] };
  }, [rows, edits, date]);

  const markedCount = Object.keys(draft).length;
  const presentCount = Object.values(draft).filter((s) => s === 'PRESENT' || s === 'LATE').length;
  const hasChanges = Object.keys(edits[date] ?? {}).length > 0;

  const setForDay = (next: Record<string, AttendanceStatus>) =>
    setEdits((e) => ({ ...e, [date]: { ...e[date], ...next } }));

  const cycle = (id: string) => {
    const current = draft[id];
    const next = current
      ? STATUS_CYCLE[(STATUS_CYCLE.indexOf(current) + 1) % STATUS_CYCLE.length]!
      : 'PRESENT';
    setForDay({ [id]: next });
  };

  const allPresent = () =>
    setForDay(Object.fromEntries(rows.map((r) => [r.id, 'PRESENT' as const])));

  const save = () =>
    mark.mutate(
      {
        date,
        records: Object.entries(draft).map(([studentId, status]) => ({ studentId, status })),
      },
      {
        onSuccess: (res) => {
          setEdits((e) => ({ ...e, [date]: {} }));
          Alert.alert('Saved ✓', `${res.saved} students ki attendance save ho gayi.`);
        },
        onError: (e) => Alert.alert('Save failed', e.message),
      },
    );

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
      footer={
        rows.length ? (
          <Button
            title={
              markedCount ? `Save · ${presentCount}/${rows.length} present` : 'Tap students to mark'
            }
            size="lg"
            icon="cloud-upload-outline"
            disabled={!markedCount || (!hasChanges && markedCount === rows.length)}
            loading={mark.isPending}
            onPress={save}
          />
        ) : null
      }
    >
      <ScreenHeader overline="Upload" title="Attendance" />

      {/* Day switcher: arrows instead of a date picker = fewer taps for nearby days. */}
      <View
        style={[styles.dateRow, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}
      >
        <Pressable
          onPress={() => setDate(shiftDate(date, -1))}
          style={styles.arrow}
          accessibilityLabel="Previous day"
        >
          <Ionicons name="chevron-back" size={24} color={colors.primary} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <AppText variant="label" color={colors.primary}>
            {date === todayIso ? 'Today' : formatDate(`${date}T00:00:00Z`, { weekday: 'long' })}
          </AppText>
          <AppText variant="caption" muted>
            {formatDate(`${date}T00:00:00Z`)}
          </AppText>
        </View>
        <Pressable
          onPress={() => setDate(shiftDate(date, 1))}
          disabled={date >= todayIso}
          style={[styles.arrow, date >= todayIso && { opacity: 0.3 }]}
          accessibilityLabel="Next day"
        >
          <Ionicons name="chevron-forward" size={24} color={colors.primary} />
        </Pressable>
      </View>

      <HolidayToggle date={date} />

      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState icon="people-outline" title="Koi student nahi" />
      ) : (
        <>
          <Button
            title="Mark all present"
            icon="checkmark-done"
            variant="outline"
            onPress={allPresent}
          />
          <View style={{ gap: spacing.sm }}>
            {rows.map((r) => {
              const status = draft[r.id];
              const meta = status ? ATTENDANCE_META[status] : null;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => cycle(r.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${r.name}, ${meta?.label ?? 'not marked'}. Tap to change.`}
                  style={({ pressed }) => [
                    styles.student,
                    {
                      borderColor: meta ? colors.border : colors.primary,
                      borderStyle: meta ? 'solid' : 'dashed',
                      borderRadius: radius.lg,
                      backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                      gap: spacing.md,
                    },
                  ]}
                >
                  <Avatar name={r.name} uri={r.avatarUrl} size={40} />
                  <AppText variant="label" style={{ flex: 1 }}>
                    {r.name}
                  </AppText>
                  {meta ? <Chip {...meta} /> : <Chip label="Tap to mark" />}
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  dateRow: { flexDirection: 'row', alignItems: 'center', padding: 4 },
  arrow: { width: HIT_TARGET, height: HIT_TARGET, alignItems: 'center', justifyContent: 'center' },
  student: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 12,
    minHeight: 64,
  },
});
