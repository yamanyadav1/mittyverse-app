import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Button, Chip, SectionHeader } from '@/components/ui';
import { useIsAdmin } from '@/features/admin/admin.api';
import { attendanceChip } from '@/features/attendance/attendance.ui';
import { useAppTheme } from '@/theme';
import type { LessonDetail, SessionAttendance } from '@/types/models';

const PREVIEW = 6;

/** One number in the summary strip. */
function Count({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <View style={styles.count}>
      <AppText variant="heading" color={color}>
        {value}
      </AppText>
      <AppText variant="caption" muted>
        {label}
      </AppText>
    </View>
  );
}

/**
 * Attendance for the session's day. Students see their own status and the class total;
 * mentors see the whole register and can open it to mark or change it.
 */
export function SessionAttendanceCard({
  lesson,
  attendance: a,
  isMentor,
}: {
  lesson: LessonDetail;
  attendance: SessionAttendance;
  isMentor: boolean;
}) {
  const { colors, spacing, radius } = useAppTheme();
  const [showAll, setShowAll] = useState(false);
  const isAdmin = useIsAdmin();
  const mine = attendanceChip(lesson.myAttendance);
  const toneColor = {
    success: [colors.successSoft, colors.success],
    warning: [colors.warningSoft, colors.warning],
    danger: [colors.dangerSoft, colors.danger],
    info: [colors.infoSoft, colors.info],
  } as Record<string, [string, string]>;
  const [mineBg, mineFg] = (mine && toneColor[mine.tone]) || [colors.surfaceAlt, colors.textMuted];
  const attended = a.present + a.late;
  const students = a.students ?? [];
  const shown = showAll ? students : students.slice(0, PREVIEW);
  const openRegister = () =>
    router.push({
      pathname: isAdmin ? '/admin/attendance' : '/mentor/attendance',
      params: {
        date: lesson.date.slice(0, 10),
        ...(lesson.batch ? { batchId: lesson.batch.id } : {}),
      },
    });

  return (
    <View
      style={[
        styles.card,
        {
          borderRadius: radius.lg,
          borderColor: colors.border,
          padding: spacing.md,
          gap: spacing.md,
        },
      ]}
    >
      <SectionHeader
        title="Attendance"
        actionLabel={isMentor ? (a.marked ? 'Edit' : 'Mark') : undefined}
        onAction={isMentor ? openRegister : undefined}
      />

      {!isMentor ? (
        <View style={[styles.row, { gap: spacing.md }]}>
          <View style={[styles.icon, { backgroundColor: mineBg }]}>
            <Ionicons name={mine?.icon ?? 'hourglass-outline'} size={22} color={mineFg} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="label">
              {mine ? `You were ${mine.label.toLowerCase()}` : 'Not marked yet'}
            </AppText>
            <AppText variant="caption" muted>
              {a.marked
                ? `${attended} of ${a.total} students attended this class`
                : 'Your mentor marks attendance during or after class.'}
            </AppText>
          </View>
        </View>
      ) : null}

      {isMentor ? (
        <>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <Count value={a.present} label="Present" color={colors.success} />
            <Count value={a.late} label="Late" color={colors.warning} />
            <Count value={a.absent} label="Absent" color={colors.danger} />
            <Count value={a.total - a.marked} label="Not marked" color={colors.textMuted} />
          </View>
          {students.length ? (
            <View>
              {shown.map((s, i) => {
                const chip = attendanceChip(s.status);
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => router.push({ pathname: '/users/[id]', params: { id: s.id } })}
                    accessibilityRole="button"
                    style={[
                      styles.row,
                      styles.student,
                      { gap: spacing.md },
                      i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                    ]}
                  >
                    <Avatar name={s.name} uri={s.avatarUrl} size={32} />
                    <AppText variant="label" style={{ flex: 1 }} numberOfLines={1}>
                      {s.name}
                    </AppText>
                    {chip ? <Chip {...chip} /> : <Chip label="Not marked" />}
                  </Pressable>
                );
              })}
              {students.length > PREVIEW ? (
                <Pressable
                  onPress={() => setShowAll((v) => !v)}
                  accessibilityRole="button"
                  style={{ paddingTop: spacing.sm }}
                >
                  <AppText variant="label" color={colors.primary}>
                    {showAll ? 'Show less' : `Show all ${students.length} students`}
                  </AppText>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <AppText muted>No students in this class.</AppText>
          )}
          {!a.marked && students.length ? (
            <Button title="Mark attendance" icon="checkbox-outline" onPress={openRegister} />
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  count: { alignItems: 'center', flex: 1 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  student: { minHeight: 50, paddingVertical: 6 },
});
