import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  DatePickerModal,
  Avatar,
  Button,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
  TextField,
} from '@/components/ui';
import { HolidayToggle } from '@/features/attendance/HolidayToggle';
import { useDailyAttendance, useMarkAttendance } from '@/features/attendance/attendance.api';
import { timeRange } from '@/features/lessons/classTime';
import { AppBar } from '@/features/home/HomeParts';
import { lessonCover } from '@/features/lessons/lessonCover';
import { useLessons } from '@/features/lessons/lessons.api';
import { useBatches } from '@/features/users/users.api';
import { fonts, surfaceCard, useAppTheme } from '@/theme';
import type { AttendanceStatus } from '@/types/models';
import { shiftDate, toIsoDate } from '@/utils/format';

const WEEKDAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Monday of the week that contains `iso`. */
function weekStart(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  return shiftDate(iso, -((d.getDay() + 6) % 7));
}

type Quick = { status: AttendanceStatus; letter: string; label: string };
const QUICK: Quick[] = [
  { status: 'PRESENT', letter: 'P', label: 'Present' },
  { status: 'ABSENT', letter: 'A', label: 'Absent' },
  { status: 'LATE', letter: 'L', label: 'Late' },
];

/**
 * Mentor attendance: pick a day (week strip) and batch, see the class and a live
 * summary, "Mark all present", then one tap per exception (P / A / L), then Save.
 */
export default function MentorAttendance() {
  const { colors, spacing, radius } = useAppTheme();
  const params = useLocalSearchParams<{ date?: string; batchId?: string }>();
  const todayIso = toIsoDate(new Date());
  const [date, setDate] = useState(params.date ?? todayIso);
  // The week shown in the strip. Arrows move only this; the chosen day stays until tapped.
  const [weekOf, setWeekOf] = useState(params.date ?? todayIso);
  const [picking, setPicking] = useState(false);
  const chooseDate = (iso: string) => {
    setDate(iso);
    setWeekOf(iso);
  };
  const [batchId, setBatchId] = useState<string | null>(params.batchId ?? null);

  // Opened from a session ("Mark" / "Edit"): jump to that day and class.
  const [lastParams, setLastParams] = useState(params);
  if (params.date !== lastParams.date || params.batchId !== lastParams.batchId) {
    setLastParams(params);
    if (params.date) chooseDate(params.date);
    setBatchId(params.batchId ?? null);
  }
  const [batchOpen, setBatchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const query = useDeferredValue(search.trim().toLowerCase());

  const batches = useBatches();
  const lessons = useLessons();
  const q = useDailyAttendance(date, batchId);
  const mark = useMarkAttendance();
  // Unsaved changes per day+batch. Effective state = server data + edits.
  const editKey = `${date}|${batchId ?? 'all'}`;
  // null = the mentor took the mark off again (tap the selected P/A/L a second time).
  const [edits, setEdits] = useState<Record<string, Record<string, AttendanceStatus | null>>>({});

  const rows = useMemo(() => q.data ?? [], [q.data]);
  const draft = useMemo(() => {
    const merged: Record<string, AttendanceStatus> = {};
    rows.forEach((r) => {
      if (r.status) merged[r.id] = r.status;
    });
    for (const [id, s] of Object.entries(edits[editKey] ?? {})) {
      if (s) merged[id] = s;
      else delete merged[id];
    }
    return merged;
  }, [rows, edits, editKey]);

  const counts = useMemo(() => {
    const c = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
    rows.forEach((r) => {
      const s = draft[r.id];
      if (s) c[s] += 1;
    });
    return c;
  }, [rows, draft]);
  const total = rows.length;
  const marked = counts.PRESENT + counts.ABSENT + counts.LATE + counts.EXCUSED;
  const attended = counts.PRESENT + counts.LATE;
  const pct = total ? Math.round((attended / total) * 100) : 0;
  const changed = Object.keys(edits[editKey] ?? {}).length;

  const setStatus = (next: Record<string, AttendanceStatus | null>) =>
    setEdits((e) => ({ ...e, [editKey]: { ...e[editKey], ...next } }));
  const allPresent = () =>
    setStatus(Object.fromEntries(rows.map((r) => [r.id, 'PRESENT' as const])));

  const save = () => {
    const records = Object.entries(draft).map(([studentId, status]) => ({ studentId, status }));
    // Saved marks the mentor took off again.
    const clear = rows.filter((r) => r.status && !draft[r.id]).map((r) => r.id);
    if (!records.length && !clear.length) {
      setEdits((e) => ({ ...e, [editKey]: {} }));
      return;
    }
    mark.mutate(
      { date, records, clear },
      {
        onSuccess: (res) => {
          setEdits((e) => ({ ...e, [editKey]: {} }));
          Alert.alert(
            'Attendance saved',
            `Saved attendance for ${res.saved} students${res.cleared ? `, cleared ${res.cleared}` : ''}.`,
          );
        },
        onError: (e) => Alert.alert('Save failed', e.message),
      },
    );
  };

  const start = weekStart(weekOf);
  const days = Array.from({ length: 7 }, (_, i) => shiftDate(start, i));
  const lesson = lessons.data?.find((l) => l.date.slice(0, 10) === date) ?? null;
  const batchName = batches.data?.find((b) => b.id === batchId)?.name ?? 'All batches';
  const visible = query ? rows.filter((r) => r.name.toLowerCase().includes(query)) : rows;
  const monthLabel = new Date(`${start}T12:00:00`).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void q.refetch()}
      header={<AppBar title="Attendance" />}
      refreshing={q.isRefetching}
      footer={
        total ? (
          <Button
            title={
              changed
                ? `Save attendance (${marked}/${total})`
                : marked === total
                  ? 'All saved'
                  : `Mark students to save (${marked}/${total})`
            }
            size="lg"
            icon="cloud-upload-outline"
            disabled={!changed}
            loading={mark.isPending}
            onPress={save}
          />
        ) : null
      }
    >
      <ScreenHeader
        title="Attendance"
        right={
          <Pressable
            onPress={() => setBatchOpen((o) => !o)}
            accessibilityRole="button"
            accessibilityLabel={`Batch: ${batchName}`}
            style={[
              styles.filter,
              {
                borderColor: batchOpen ? colors.primary : colors.border,
                borderRadius: radius.pill,
              },
            ]}
          >
            <Ionicons name="layers-outline" size={15} color={colors.primary} />
            <AppText variant="label" style={{ fontSize: 13 }} numberOfLines={1}>
              {batchName}
            </AppText>
            <Ionicons
              name={batchOpen ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={colors.text}
            />
          </Pressable>
        }
      />
      {batchOpen ? (
        <View style={[styles.row, { flexWrap: 'wrap', gap: spacing.sm }]}>
          {[{ id: null, name: 'All batches' }, ...(batches.data ?? [])].map((b) => {
            const on = b.id === batchId;
            return (
              <Pressable
                key={b.id ?? 'all'}
                onPress={() => {
                  setBatchId(b.id);
                  setBatchOpen(false);
                }}
                style={[
                  styles.chip,
                  {
                    borderRadius: radius.pill,
                    borderColor: on ? colors.primary : colors.border,
                    backgroundColor: on ? colors.primary : colors.surface,
                  },
                ]}
              >
                <AppText variant="label" color={on ? colors.onPrimary : colors.text}>
                  {b.name}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {/* Week strip */}
      <View style={{ gap: spacing.sm }}>
        <View style={styles.row}>
          <AppText variant="label" style={{ flex: 1 }}>
            {monthLabel}
          </AppText>
          <Pressable
            onPress={() => setPicking(true)}
            accessibilityRole="button"
            accessibilityLabel="Pick a date"
            hitSlop={6}
            style={[styles.pick, { borderColor: colors.outline, borderRadius: radius.pill }]}
          >
            <Ionicons name="calendar-outline" size={15} color={colors.primary} />
            <AppText variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
              Pick date
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => setWeekOf(shiftDate(start, -7))}
            accessibilityLabel="Previous week"
            hitSlop={8}
            style={styles.arrow}
          >
            <Ionicons name="chevron-back" size={20} color={colors.primary} />
          </Pressable>
          <Pressable
            onPress={() => setWeekOf(shiftDate(start, 7))}
            disabled={start >= weekStart(todayIso)}
            accessibilityLabel="Next week"
            hitSlop={8}
            style={[styles.arrow, start >= weekStart(todayIso) && { opacity: 0.3 }]}
          >
            <Ionicons name="chevron-forward" size={20} color={colors.primary} />
          </Pressable>
        </View>
        <View style={[styles.row, { gap: 6 }]}>
          {days.map((d, i) => {
            const on = d === date;
            const future = d > todayIso;
            const isTodayCell = d === todayIso;
            return (
              <Pressable
                key={d}
                disabled={future}
                onPress={() => chooseDate(d)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={d}
                style={[
                  styles.day,
                  {
                    borderRadius: radius.md,
                    backgroundColor: on ? colors.primary : colors.surface,
                    borderColor: on ? colors.primary : isTodayCell ? colors.primary : colors.border,
                    opacity: future ? 0.35 : 1,
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  color={on ? 'rgba(255,255,255,0.8)' : colors.textMuted}
                  style={{ fontSize: 11 }}
                >
                  {WEEKDAY[i]}
                </AppText>
                <AppText variant="label" color={on ? colors.onPrimary : colors.text}>
                  {Number(d.slice(8, 10))}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <DatePickerModal
        visible={picking}
        value={date}
        max={todayIso}
        title="Attendance for which day?"
        onSelect={chooseDate}
        onClose={() => setPicking(false)}
      />

      {/* The class on this day */}
      {lesson ? (
        <Pressable
          onPress={() => router.push({ pathname: '/lessons/[id]', params: { id: lesson.id } })}
          accessibilityRole="button"
          style={[
            styles.row,
            styles.classCard,
            { ...surfaceCard, gap: spacing.md, borderRadius: radius.lg },
          ]}
        >
          <Image source={lessonCover(lesson)} style={styles.classImg} contentFit="cover" />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
              {date === todayIso ? "Today's class" : 'Class'}
            </AppText>
            <AppText variant="label" numberOfLines={2}>
              {lesson.title}
            </AppText>
            <AppText variant="caption" muted>
              {timeRange(lesson) ?? lesson.mentor.name}
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      ) : (
        <View
          style={[
            styles.row,
            styles.classCard,
            {
              ...surfaceCard,
              gap: spacing.sm,
              borderRadius: radius.lg,
              backgroundColor: colors.surfaceAlt,
            },
          ]}
        >
          <Ionicons name="book-outline" size={20} color={colors.textMuted} />
          <AppText muted style={{ flex: 1 }}>
            No class posted for this day.
          </AppText>
        </View>
      )}

      <HolidayToggle date={date} />

      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : total === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No students here"
          message="Students in this batch will appear here."
        />
      ) : (
        <>
          {/* Summary */}
          <View style={[styles.summary, { borderRadius: radius.lg + 4 }]}>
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
                  style={{ fontFamily: fonts.display, fontWeight: '700', fontSize: 24 }}
                >
                  {pct}%
                </AppText>
                <AppText variant="caption" color="rgba(255,255,255,0.8)" style={{ fontSize: 11 }}>
                  present
                </AppText>
              </View>
              <View style={{ flex: 1, gap: 8 }}>
                <View style={[styles.row, { flexWrap: 'wrap', columnGap: 14, rowGap: 6 }]}>
                  <Stat dot="#4ADE80" label="Present" value={counts.PRESENT} />
                  <Stat dot="#F87171" label="Absent" value={counts.ABSENT} />
                  <Stat dot="#FACC15" label="Late" value={counts.LATE} />
                  <Stat dot="rgba(255,255,255,0.45)" label="Not marked" value={total - marked} />
                </View>
                <View style={styles.stack}>
                  {[
                    { n: counts.PRESENT, c: '#4ADE80' },
                    { n: counts.LATE, c: '#FACC15' },
                    { n: counts.ABSENT, c: '#F87171' },
                  ].map((seg, i) =>
                    seg.n ? <View key={i} style={{ flex: seg.n, backgroundColor: seg.c }} /> : null,
                  )}
                  {total - marked ? (
                    <View
                      style={{ flex: total - marked, backgroundColor: 'rgba(255,255,255,0.2)' }}
                    />
                  ) : null}
                </View>
              </View>
            </View>
            <Pressable
              onPress={allPresent}
              accessibilityRole="button"
              style={({ pressed }) => [styles.allBtn, pressed && { opacity: 0.85 }]}
            >
              <Ionicons name="checkmark-done" size={18} color={colors.primary} />
              <AppText variant="label" color={colors.primary}>
                Mark all present
              </AppText>
            </Pressable>
          </View>

          <TextField
            icon="search-outline"
            placeholder="Search students"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
          />

          <View
            style={[
              styles.list,
              {
                ...surfaceCard,
                borderRadius: radius.lg,
                paddingHorizontal: spacing.md,
              },
            ]}
          >
            {visible.map((r, i) => {
              const status = draft[r.id];
              return (
                <View
                  key={r.id}
                  style={[
                    styles.row,
                    styles.student,
                    { gap: spacing.md },
                    i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                  ]}
                >
                  <Avatar name={r.name} uri={r.avatarUrl} size={40} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="label" numberOfLines={1}>
                      {r.name}
                    </AppText>
                    <AppText variant="caption" muted>
                      {status === 'EXCUSED' ? 'Excused' : status ? '' : 'Not marked'}
                    </AppText>
                  </View>
                  <View style={[styles.row, { gap: 6 }]}>
                    {QUICK.map((qk) => {
                      const on = status === qk.status;
                      const tone =
                        qk.status === 'PRESENT'
                          ? colors.success
                          : qk.status === 'ABSENT'
                            ? colors.danger
                            : colors.warning;
                      return (
                        <Pressable
                          key={qk.status}
                          onPress={() => setStatus({ [r.id]: on ? null : qk.status })}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: on }}
                          accessibilityLabel={`${r.name}: ${qk.label}`}
                          hitSlop={4}
                          style={[
                            styles.quick,
                            {
                              borderColor: on ? tone : colors.border,
                              backgroundColor: on ? tone : colors.surface,
                            },
                          ]}
                        >
                          <AppText
                            variant="label"
                            color={on ? '#fff' : colors.textMuted}
                            style={{ fontSize: 14 }}
                          >
                            {qk.letter}
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}
            {!visible.length ? (
              <AppText muted style={{ paddingVertical: spacing.md }}>
                No student matches “{search.trim()}”.
              </AppText>
            ) : null}
          </View>
        </>
      )}
    </Screen>
  );
}

function Stat({ dot, label, value }: { dot: string; label: string; value: number }) {
  return (
    <View style={[styles.row, { gap: 6 }]}>
      <View style={[styles.dot, { backgroundColor: dot }]} />
      <AppText variant="label" color="#fff">
        {value}
      </AppText>
      <AppText variant="caption" color="rgba(255,255,255,0.8)">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    maxWidth: 170,
  },
  chip: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 },
  pick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 6,
  },
  arrow: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: { flex: 1, alignItems: 'center', paddingVertical: 8, borderWidth: 1, gap: 2 },
  classCard: { borderWidth: 1, padding: 10 },
  classImg: { width: 64, height: 48, borderRadius: 8 },
  summary: { overflow: 'hidden', padding: 18, gap: 14 },
  ring: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 9, height: 9, borderRadius: 5 },
  stack: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  allBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingVertical: 11,
  },
  list: { borderWidth: 1 },
  student: { minHeight: 64, paddingVertical: 8 },
  quick: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
