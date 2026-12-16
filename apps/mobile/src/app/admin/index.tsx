import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Button, ErrorView, LoadingView, Screen } from '@/components/ui';
import { ROLE_LABEL, useAdminOverview, type PersonRole } from '@/features/admin/admin.api';
import { Image } from 'expo-image';

import { AppBar, openLesson, useNow } from '@/features/home/HomeParts';
import { classState, formatDuration, timeRange } from '@/features/lessons/classTime';
import { lessonCover } from '@/features/lessons/lessonCover';
import { useResponsive } from '@/hooks/useResponsive';
import { fonts, surfaceCard, useAppTheme } from '@/theme';
import { formatDate, formatDateTime, formatMoney } from '@/utils/format';

type IconName = ComponentProps<typeof Ionicons>['name'];

const ROLE_TINT: Record<PersonRole, { bg: string; fg: string }> = {
  STUDENT: { bg: '#EBDCFF', fg: '#260059' },
  MENTOR: { bg: '#EADDFF', fg: '#230C4B' },
  PARENT: { bg: '#E8E8E8', fg: '#4A4451' },
};

function ListHeader({ title, badge, onAll }: { title: string; badge: string; onAll: () => void }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.row, { gap: 8 }]}>
      <AppText variant="heading" color="#3B1179">
        {title}
      </AppText>
      <View style={[styles.rolePill, { backgroundColor: '#E8E8E8' }]}>
        <AppText variant="caption" muted style={{ fontSize: 11, fontWeight: '500' }}>
          {badge}
        </AppText>
      </View>
      <View style={{ flex: 1 }} />
      <Pressable
        onPress={onAll}
        accessibilityRole="button"
        hitSlop={8}
        style={[styles.row, { gap: 2 }]}
      >
        <AppText variant="label" color={colors.primary}>
          View All
        </AppText>
        <Ionicons name="chevron-forward" size={16} color={colors.primary} />
      </Pressable>
    </View>
  );
}

/** Big number tile that opens the matching list. */
function Stat({
  icon,
  label,
  value,
  hint,
  tone,
  href,
}: {
  icon: IconName;
  label: string;
  value: string;
  hint?: string;
  tone?: string;
  href: Href;
}) {
  const { colors, spacing, radius } = useAppTheme();
  const color = tone ?? colors.primary;
  return (
    <Pressable
      onPress={() => router.push(href)}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      style={({ pressed }) => [
        styles.stat,
        {
          ...surfaceCard,
          borderRadius: radius.lg,
          backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
          gap: spacing.xs,
        },
      ]}
    >
      <View
        style={[styles.statIcon, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md }]}
      >
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <AppText
        style={{ fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color, marginTop: 4 }}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </AppText>
      <AppText variant="caption" muted numberOfLines={1} style={{ fontWeight: '600' }}>
        {label}
      </AppText>
      {hint ? (
        <AppText variant="caption" muted numberOfLines={1}>
          {hint}
        </AppText>
      ) : null}
    </Pressable>
  );
}

const peopleHref = (role: PersonRole): Href => ({ pathname: '/admin/people', params: { role } });

/** Admin dashboard: the whole makerspace in numbers, then what changed recently. */
export default function AdminHome() {
  const { colors, spacing, radius } = useAppTheme();
  const { width } = useResponsive();
  const qc = useQueryClient();
  const q = useAdminOverview();
  const [refreshing, setRefreshing] = useState(false);
  const half = { width: width >= 600 ? '23.5%' : '48.5%' } as const;

  const onRefresh = async () => {
    setRefreshing(true);
    await qc.invalidateQueries();
    setRefreshing(false);
  };

  const d = q.data;
  const now = useNow();
  const live = d?.liveLessons ?? [];
  return (
    <Screen
      scroll
      onRefresh={onRefresh}
      refreshing={refreshing}
      style={{ gap: spacing.lg }}
      header={<AppBar title="Admin" />}
    >
      <Button
        title="Verify pickup"
        variant="outline"
        icon="id-card-outline"
        onPress={() => router.push('/verify-pickup')}
      />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : d ? (
        <>
          <View style={[styles.grid, { gap: spacing.sm }]}>
            <View style={half}>
              <Stat
                icon="school-outline"
                label="Students"
                value={String(d.students)}
                href={peopleHref('STUDENT')}
              />
            </View>
            <View style={half}>
              <Stat
                icon="ribbon-outline"
                label="Mentors"
                value={String(d.mentors)}
                href={peopleHref('MENTOR')}
              />
            </View>
            <View style={half}>
              <Stat
                icon="people-outline"
                label="Parents"
                value={String(d.parents)}
                href={peopleHref('PARENT')}
              />
            </View>
            <View style={half}>
              <Stat
                icon="layers-outline"
                label="Batches"
                value={String(d.batches)}
                href="/batches"
              />
            </View>
            <View style={half}>
              <Stat
                icon="calendar-outline"
                label="Attendance (30 days)"
                value={d.attendanceRate30Days === null ? '–' : `${d.attendanceRate30Days}%`}
                tone={colors.success}
                href="/admin/attendance"
              />
            </View>
            <View style={half}>
              <Stat
                icon="easel-outline"
                label="Sessions (30 days)"
                value={String(d.sessionsLast30Days)}
                href="/sessions"
              />
            </View>
            <View style={half}>
              <Stat
                icon="wallet-outline"
                label="Fees due"
                value={formatMoney(d.feesDue)}
                hint={`${d.studentsWithDues} students${d.feesOverdue ? ` · ${formatMoney(d.feesOverdue)} late` : ''}`}
                tone={d.feesDue ? colors.warning : colors.success}
                href="/fees/overview"
              />
            </View>
            <View style={half}>
              <Stat
                icon="clipboard-outline"
                label="Task proof to check"
                value={String(d.submissionsToReview)}
                tone={d.submissionsToReview ? colors.warning : colors.success}
                href="/tasks/all"
              />
            </View>
          </View>

          <View style={{ gap: spacing.sm }}>
            <ListHeader
              title="Live Now"
              badge={`${live.length} running`}
              onAll={() => router.push('/sessions')}
            />
            {live.length ? (
              live.map((l) => {
                const state = classState(l, now);
                return (
                  <Pressable
                    key={l.id}
                    onPress={() => openLesson(l.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Live now: ${l.title}`}
                    style={({ pressed }) => [
                      styles.live,
                      {
                        ...surfaceCard,
                        borderRadius: radius.lg,
                        backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                        gap: spacing.md,
                      },
                    ]}
                  >
                    <Image
                      source={lessonCover(l)}
                      style={[styles.liveImg, { borderRadius: radius.md }]}
                      contentFit="cover"
                    />
                    <View style={{ flex: 1, gap: 4 }}>
                      <View style={[styles.livePill, { backgroundColor: colors.danger }]}>
                        <View style={styles.liveDot} />
                        <AppText
                          variant="caption"
                          color="#fff"
                          style={{ fontWeight: '700', fontSize: 11 }}
                        >
                          Live Now
                        </AppText>
                      </View>
                      <AppText variant="label" numberOfLines={2} style={{ fontSize: 15 }}>
                        {l.title}
                      </AppText>
                      <AppText variant="caption" muted numberOfLines={1}>
                        {[l.batch?.name, l.mentor.name].filter(Boolean).join(' · ')}
                      </AppText>
                      <AppText variant="caption" muted>
                        {timeRange(l)}
                        {state.kind === 'live'
                          ? ` · ${formatDuration(state.remainingMin)} left`
                          : ''}
                      </AppText>
                      {state.kind === 'live' ? (
                        <View style={[styles.track, { backgroundColor: '#E2E2E2' }]}>
                          <View
                            style={[
                              styles.fill,
                              {
                                width: `${state.progress * 100}%`,
                                backgroundColor: colors.primary,
                              },
                            ]}
                          />
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })
            ) : (
              <View
                style={[styles.live, { ...surfaceCard, borderRadius: radius.lg, gap: spacing.md }]}
              >
                <View
                  style={[
                    styles.statIcon,
                    { backgroundColor: colors.surfaceAlt, borderRadius: radius.md },
                  ]}
                >
                  <Ionicons name="radio-outline" size={18} color={colors.textMuted} />
                </View>
                <AppText muted style={{ flex: 1 }}>
                  No class is live right now.
                </AppText>
              </View>
            )}
          </View>

          <View style={{ gap: spacing.sm }}>
            <ListHeader
              title="Latest Sessions"
              badge="Recent"
              onAll={() => router.push('/sessions')}
            />
            {d.recentLessons.map((l) => (
              <Pressable
                key={l.id}
                onPress={() => openLesson(l.id)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.session,
                  {
                    ...surfaceCard,
                    borderRadius: radius.lg,
                    backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                    gap: spacing.sm,
                  },
                ]}
              >
                <View style={[styles.row, { alignItems: 'flex-start', gap: spacing.sm }]}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <AppText variant="label" numberOfLines={2} style={{ fontSize: 16 }}>
                      {l.title}
                    </AppText>
                    <View style={[styles.row, { gap: 6 }]}>
                      <Ionicons name="time-outline" size={15} color={colors.primary} />
                      <AppText variant="caption" muted>
                        {formatDate(l.date, { weekday: 'short' })}
                      </AppText>
                    </View>
                  </View>
                  {l.batch ? (
                    <View
                      style={[
                        styles.rolePill,
                        { backgroundColor: '#EADDFF', borderRadius: 6, maxWidth: '45%' },
                      ]}
                    >
                      <AppText
                        variant="caption"
                        color="#230C4B"
                        numberOfLines={1}
                        style={{ fontSize: 11, fontWeight: '600' }}
                      >
                        {l.batch.name}
                      </AppText>
                    </View>
                  ) : null}
                </View>
                <View style={[styles.row, { gap: 6 }]}>
                  <Avatar name={l.mentor.name} size={24} />
                  <AppText variant="caption" muted style={{ fontWeight: '600' }}>
                    {l.mentor.name}
                  </AppText>
                </View>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  stat: { borderWidth: 1, padding: 14, minHeight: 104 },
  list: { overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 8 },
  member: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  rolePill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  session: { padding: 16 },
  live: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  liveImg: { width: 76, height: 76 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 2 },
  fill: { height: '100%', borderRadius: 3 },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
