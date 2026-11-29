import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Chip, Screen, ScreenHeader } from '@/components/ui';
import { AttendanceCalendar } from '@/features/attendance/AttendanceCalendar';
import { useMyAttendance } from '@/features/attendance/attendance.api';
import { ATTENDANCE_META } from '@/features/attendance/attendance.ui';
import { useLessons } from '@/features/lessons/lessons.api';
import { ChildSwitcher } from '@/features/parents/ChildSwitcher';
import { useActiveChild } from '@/features/parents/parents.api';
import { fonts, useAppTheme } from '@/theme';
import type { AttendanceRecord } from '@/types/models';
import { firstName, formatDate } from '@/utils/format';

const attended = (r: AttendanceRecord) => r.status === 'PRESENT' || r.status === 'LATE';

/** Consecutive attended classes, counting back from the latest record. */
function streakOf(records: AttendanceRecord[]) {
  const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date));
  let n = 0;
  for (const r of sorted) {
    if (r.status === 'EXCUSED') continue;
    if (!attended(r)) break;
    n += 1;
  }
  return n;
}

function SummaryHero() {
  const { colors, spacing, radius } = useAppTheme();
  const q = useMyAttendance();
  const child = useActiveChild();
  const s = q.data?.summary;
  const pct = s?.percentage ?? 0;
  const streak = q.data ? streakOf(q.data.records) : 0;
  const total = s?.total ?? 0;
  const segments = s
    ? [
        { n: s.present, c: '#4ADE80' },
        { n: s.late, c: '#FACC15' },
        { n: s.absent, c: '#F87171' },
      ]
    : [];

  return (
    <View style={[styles.hero, { borderRadius: radius.lg + 4 }]}>
      <LinearGradient
        colors={[colors.primaryDark, colors.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={styles.ring}>
          <AppText
            color="#fff"
            style={{ fontFamily: fonts.display, fontWeight: '700', fontSize: 28 }}
          >
            {pct}%
          </AppText>
          <AppText variant="caption" color="rgba(255,255,255,0.8)" style={{ fontSize: 11 }}>
            overall
          </AppText>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <AppText variant="overline" color="rgba(255,255,255,0.8)">
            {child ? `${firstName(child.name)}'s attendance` : 'Your attendance'}
          </AppText>
          <AppText
            color="#fff"
            style={{ fontFamily: fonts.display, fontWeight: '700', fontSize: 22, lineHeight: 27 }}
          >
            {s ? `${s.present + s.late} / ${total} classes` : '–'}
          </AppText>
          {streak > 0 ? (
            <View style={[styles.streak, { borderRadius: radius.pill }]}>
              <AppText variant="caption" color="#fff" style={{ fontWeight: '700' }}>
                🔥 {streak}-class streak
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
      <View style={styles.stack}>
        {segments.map((seg, i) =>
          seg.n ? <View key={i} style={{ flex: seg.n, backgroundColor: seg.c }} /> : null,
        )}
      </View>
      <View style={[styles.row, { gap: 14, flexWrap: 'wrap' }]}>
        {[
          { label: 'Present', value: s?.present ?? 0, c: '#4ADE80' },
          { label: 'Late', value: s?.late ?? 0, c: '#FACC15' },
          { label: 'Absent', value: s?.absent ?? 0, c: '#F87171' },
        ].map((x) => (
          <View key={x.label} style={[styles.row, { gap: 6 }]}>
            <View style={[styles.dot, { backgroundColor: x.c }]} />
            <AppText variant="label" color="#fff">
              {x.value}
            </AppText>
            <AppText variant="caption" color="rgba(255,255,255,0.8)">
              {x.label}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Latest records with the class taught that day. */
function RecentRecords() {
  const { colors, spacing, radius } = useAppTheme();
  const q = useMyAttendance();
  const lessons = useLessons();
  const records = [...(q.data?.records ?? [])]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);
  if (!records.length) return null;
  const lessonOn = (date: string) =>
    lessons.data?.find((l) => l.date.slice(0, 10) === date.slice(0, 10));

  return (
    <View style={{ gap: spacing.sm }}>
      <AppText
        style={{ fontFamily: fonts.display, fontWeight: '700', fontSize: 22, lineHeight: 27 }}
      >
        Recent Classes
      </AppText>
      <View
        style={[
          styles.list,
          { borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: spacing.md },
        ]}
      >
        {records.map((r, i) => {
          const lesson = lessonOn(r.date);
          const meta = ATTENDANCE_META[r.status];
          return (
            <Pressable
              key={r.id}
              disabled={!lesson}
              onPress={() =>
                lesson && router.push({ pathname: '/lessons/[id]', params: { id: lesson.id } })
              }
              accessibilityRole={lesson ? 'button' : undefined}
              style={({ pressed }) => [
                styles.row,
                styles.recordRow,
                { gap: spacing.md, opacity: pressed ? 0.6 : 1 },
                i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
              ]}
            >
              <View style={[styles.dateBox, { backgroundColor: colors.primarySoft }]}>
                <AppText variant="label" color={colors.primary}>
                  {new Date(r.date).getUTCDate()}
                </AppText>
                <AppText variant="caption" color={colors.primary} style={{ fontSize: 10 }}>
                  {formatDate(r.date, { day: undefined, year: undefined })}
                </AppText>
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="label" numberOfLines={1}>
                  {lesson?.title ?? 'Makerspace session'}
                </AppText>
                <AppText variant="caption" muted>
                  {formatDate(r.date, { weekday: 'short', year: undefined })}
                </AppText>
              </View>
              <Chip {...meta} />
              {lesson ? (
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function StudentAttendance() {
  const { spacing } = useAppTheme();
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['attendance'] }),
      qc.invalidateQueries({ queryKey: ['holidays'] }),
    ]);
    setRefreshing(false);
  };

  return (
    <Screen scroll onRefresh={onRefresh} refreshing={refreshing} style={{ gap: spacing.lg }}>
      <ScreenHeader title="Attendance" />
      <ChildSwitcher />
      <SummaryHero />
      <AttendanceCalendar />
      <RecentRecords />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  hero: { overflow: 'hidden', padding: 18, gap: 14 },
  ring: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  streak: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  stack: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  dot: { width: 9, height: 9, borderRadius: 5 },
  list: { borderWidth: 1 },
  recordRow: { minHeight: 62, paddingVertical: 8 },
  dateBox: {
    width: 46,
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
