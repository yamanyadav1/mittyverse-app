import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, ErrorView, LoadingView, Screen } from '@/components/ui';
import { ROLE_LABEL, useAdminOverview, type PersonRole } from '@/features/admin/admin.api';
import { Greeting, Heading, TopBar, openLesson } from '@/features/home/HomeParts';
import { useResponsive } from '@/hooks/useResponsive';
import { fonts, useAppTheme } from '@/theme';
import { formatDate, formatDateTime, formatMoney } from '@/utils/format';

type IconName = ComponentProps<typeof Ionicons>['name'];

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
          borderRadius: radius.lg,
          borderColor: colors.border,
          backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
          gap: spacing.xs,
        },
      ]}
    >
      <View style={[styles.row, { gap: 6 }]}>
        <Ionicons name={icon} size={18} color={color} />
        <AppText variant="caption" muted style={{ flex: 1 }} numberOfLines={1}>
          {label}
        </AppText>
      </View>
      <AppText
        style={{
          fontFamily: fonts.display,
          fontWeight: '700',
          fontSize: 26,
          lineHeight: 31,
          color,
        }}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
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
  return (
    <Screen scroll onRefresh={onRefresh} refreshing={refreshing} style={{ gap: spacing.lg }}>
      <TopBar profileHref="/admin/more" />
      <Greeting headline={'Your Makerspace\nat a Glance'} />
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
            <Heading
              title="New Members"
              subtitle="Latest sign-ups"
              action="View All"
              onAction={() => router.push('/admin/people')}
            />
            <View style={[styles.list, { borderColor: colors.border, borderRadius: radius.lg }]}>
              {d.recentUsers.map((u, i) => (
                <Pressable
                  key={u.id}
                  onPress={() => router.push({ pathname: '/people/[id]', params: { id: u.id } })}
                  accessibilityRole="button"
                  style={[
                    styles.item,
                    { gap: spacing.md },
                    i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                  ]}
                >
                  <Avatar name={u.name} uri={u.avatarUrl} size={38} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="label" numberOfLines={1}>
                      {u.name}
                    </AppText>
                    <AppText variant="caption" muted>
                      {ROLE_LABEL[u.role as PersonRole]} · joined {formatDateTime(u.createdAt)}
                    </AppText>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
              ))}
            </View>
          </View>

          <View style={{ gap: spacing.sm }}>
            <Heading
              title="Latest Sessions"
              subtitle="What mentors posted"
              action="View All"
              onAction={() => router.push('/sessions')}
            />
            <View style={[styles.list, { borderColor: colors.border, borderRadius: radius.lg }]}>
              {d.recentLessons.map((l, i) => (
                <Pressable
                  key={l.id}
                  onPress={() => openLesson(l.id)}
                  accessibilityRole="button"
                  style={[
                    styles.item,
                    { gap: spacing.md },
                    i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                  ]}
                >
                  <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
                    <Ionicons name="easel-outline" size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="label" numberOfLines={1}>
                      {l.title}
                    </AppText>
                    <AppText variant="caption" muted numberOfLines={1}>
                      {formatDate(l.date)} · {l.mentor.name}
                      {l.batch ? ` · ${l.batch.name}` : ''}
                    </AppText>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
              ))}
            </View>
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  stat: { borderWidth: 1, padding: 14, minHeight: 104 },
  list: { borderWidth: 1, paddingHorizontal: 14 },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 8 },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
