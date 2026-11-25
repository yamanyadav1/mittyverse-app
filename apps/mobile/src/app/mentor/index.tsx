import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Screen, SectionHeader } from '@/components/ui';
import { useDailyAttendance } from '@/features/attendance/attendance.api';
import { useAuthStore } from '@/features/auth';
import { useGallery } from '@/features/gallery/gallery.api';
import { LessonFeed } from '@/features/lessons/LessonFeed';
import { useBatches, useStudents } from '@/features/users/users.api';
import { useAppTheme } from '@/theme';
import { formatDate, toIsoDate } from '@/utils/format';

type IconName = ComponentProps<typeof Ionicons>['name'];

function Tile({
  icon,
  title,
  hint,
  onPress,
  filled,
}: {
  icon: IconName;
  title: string;
  hint: string;
  onPress: () => void;
  filled?: boolean;
}) {
  const { colors, radius } = useAppTheme();
  const fg = filled ? colors.onPrimary : colors.primary;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.tile,
        {
          borderRadius: radius.lg,
          borderColor: filled ? colors.primary : colors.border,
          backgroundColor: filled
            ? pressed
              ? colors.primaryPressed
              : colors.primary
            : pressed
              ? colors.primarySoft
              : colors.surface,
        },
      ]}
    >
      <Ionicons name={icon} size={30} color={fg} />
      <AppText variant="label" color={filled ? colors.onPrimary : colors.text}>
        {title}
      </AppText>
      <AppText
        variant="caption"
        color={filled ? 'rgba(255,255,255,0.85)' : colors.textMuted}
        style={{ textAlign: 'center' }}
      >
        {hint}
      </AppText>
    </Pressable>
  );
}

function Dashboard() {
  const { colors, spacing, radius } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const batches = useBatches();
  const students = useStudents();
  const gallery = useGallery();
  const today = useDailyAttendance(toIsoDate(new Date()));
  const [batchId, setBatchId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const batchName = batches.data?.find((b) => b.id === batchId)?.name ?? 'All batches';
  const inBatch = useMemo(() => {
    const list = students.data ?? [];
    return new Set(list.filter((s) => !batchId || s.batch?.id === batchId).map((s) => s.id));
  }, [students.data, batchId]);

  const todayIso = toIsoDate(new Date());
  const submissions = (gallery.data ?? [])
    .filter((g) => toIsoDate(new Date(g.createdAt)) === todayIso && inBatch.has(g.userId))
    .slice(0, 5);

  const total = today.data?.length ?? 0;
  const marked = today.data?.filter((r) => r.status).length ?? 0;

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <AppText variant="title" style={{ flex: 1 }}>
          Mentor Dashboard
        </AppText>
        <Pressable
          onPress={() => router.push('/mentor/profile')}
          accessibilityRole="button"
          accessibilityLabel="My profile"
        >
          <Avatar name={user?.name} uri={user?.avatarUrl} size={44} />
        </Pressable>
      </View>

      {/* Batch picker */}
      <View style={{ gap: spacing.sm }}>
        <Pressable
          onPress={() => setPickerOpen((o) => !o)}
          accessibilityRole="button"
          accessibilityLabel={`Batch: ${batchName}`}
          style={[
            styles.picker,
            { borderColor: pickerOpen ? colors.primary : colors.border, borderRadius: radius.md },
          ]}
        >
          <AppText variant="label">Batch: {batchName}</AppText>
          <Ionicons
            name={pickerOpen ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={colors.text}
          />
        </Pressable>
        {pickerOpen ? (
          <View style={[styles.row, { flexWrap: 'wrap', gap: spacing.sm }]}>
            {[{ id: null, name: 'All batches' }, ...(batches.data ?? [])].map((b) => {
              const on = b.id === batchId;
              return (
                <Pressable
                  key={b.id ?? 'all'}
                  onPress={() => {
                    setBatchId(b.id);
                    setPickerOpen(false);
                  }}
                  style={[
                    styles.batchChip,
                    {
                      borderRadius: radius.sm,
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
      </View>

      {/* Four big shortcuts */}
      <View style={{ gap: spacing.sm }}>
        <View style={[styles.gridRow, { gap: spacing.sm }]}>
          <Tile
            filled
            icon="play-circle-outline"
            title="Post Today's Work"
            hint="Upload class content & videos"
            onPress={() => router.push('/lessons/new')}
          />
          <Tile
            icon="calendar-outline"
            title="Mark Attendance"
            hint={total ? `${marked}/${total} marked today` : 'Quickly for today'}
            onPress={() => router.push('/mentor/attendance')}
          />
        </View>
        <View style={[styles.gridRow, { gap: spacing.sm }]}>
          <Tile
            icon="people-outline"
            title="Students"
            hint={`${inBatch.size} · view profiles & progress`}
            onPress={() => router.push('/mentor/students')}
          />
          <Tile
            icon="layers-outline"
            title="Batches"
            hint="Manage & add students"
            onPress={() => router.push('/mentor/students')}
          />
        </View>
      </View>

      {/* Today's student uploads */}
      <View style={{ gap: spacing.sm }}>
        <SectionHeader title="Today's Submissions" />
        {submissions.length ? (
          <View
            style={[
              styles.list,
              {
                borderColor: colors.border,
                borderRadius: radius.lg,
                paddingHorizontal: spacing.md,
              },
            ]}
          >
            {submissions.map((g, i) => (
              <Pressable
                key={g.id}
                onPress={() => router.push({ pathname: '/users/[id]', params: { id: g.userId } })}
                accessibilityRole="button"
                style={[
                  styles.row,
                  styles.subRow,
                  { gap: spacing.md },
                  i < submissions.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                {g.mediaType === 'IMAGE' ? (
                  <Image source={{ uri: g.url }} style={styles.subThumb} contentFit="cover" />
                ) : (
                  <View
                    style={[styles.subThumb, styles.center, { backgroundColor: colors.primary }]}
                  >
                    <Ionicons name="play" size={18} color={colors.onPrimary} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <AppText variant="label">{g.user?.name ?? 'Student'}</AppText>
                  <AppText variant="caption" muted numberOfLines={1}>
                    {g.caption ?? (g.mediaType === 'VIDEO' ? 'Video' : 'Photo')} ·{' '}
                    {formatDate(g.createdAt, { year: undefined })}
                  </AppText>
                </View>
                <Ionicons name="checkmark-circle" size={22} color={colors.success} />
              </Pressable>
            ))}
          </View>
        ) : (
          <AppText muted>Aaj abhi tak kisi student ne kuch upload nahi kiya.</AppText>
        )}
      </View>
    </View>
  );
}

export default function MentorHome() {
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await qc.invalidateQueries();
    setRefreshing(false);
  };

  return (
    <Screen scroll onRefresh={onRefresh} refreshing={refreshing}>
      <LessonFeed
        header={<Dashboard />}
        emptyAction={{ label: "Add today's work", onPress: () => router.push('/lessons/new') }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  batchChip: { paddingHorizontal: 14, paddingVertical: 9, borderWidth: 1 },
  gridRow: { flexDirection: 'row' },
  tile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 18,
    paddingHorizontal: 10,
    borderWidth: 1,
    minHeight: 120,
  },
  list: { borderWidth: 1 },
  subRow: { paddingVertical: 10 },
  subThumb: { width: 52, height: 40, borderRadius: 6 },
});
