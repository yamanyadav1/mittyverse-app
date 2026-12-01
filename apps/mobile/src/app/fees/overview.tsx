import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  ChoiceChip,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
  StatTile,
  TextField,
} from '@/components/ui';
import { useFeesOverview } from '@/features/fees/fees.api';
import { AppBar } from '@/features/home/HomeParts';
import { useSegments } from 'expo-router';
import { surfaceCard, useAppTheme } from '@/theme';
import type { StudentFeeStatus } from '@/types/models';
import { formatDate, formatMoney } from '@/utils/format';

type Filter = 'all' | 'due' | 'paid';

function statusLine(s: StudentFeeStatus) {
  if (s.paidUntil) return `Paid till ${formatDate(s.paidUntil)}`;
  if (s.lastPaidAt) return `Last paid ${formatDate(s.lastPaidAt)}`;
  return s.feeCount ? 'No payment yet' : 'No fees added';
}

/** Mentors: every student's fees at a glance; tap a student to manage their fees. */
export default function FeesOverviewScreen() {
  // Opened as the admin's Fees tab: no back arrow, app bar on top.
  const inTab = useSegments()[0] === 'admin';
  const { colors, spacing, radius } = useAppTheme();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const q = useFeesOverview(useDeferredValue(search.trim()));

  const all = q.data ?? [];
  const dueCount = all.filter((s) => s.due > 0).length;
  const totalDue = all.reduce((n, s) => n + s.due, 0);
  const shown = all.filter((s) =>
    filter === 'due' ? s.due > 0 : filter === 'paid' ? s.due === 0 : true,
  );

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void q.refetch()}
      header={inTab ? <AppBar title="Fees" /> : undefined}
      refreshing={q.isRefetching}
    >
      <ScreenHeader
        back={!inTab}
        title="Fees"
        subtitle="Who has paid, for which period, and what is due"
      />

      <View style={[styles.row, { gap: spacing.sm }]}>
        <View style={{ flex: 1 }}>
          <StatTile
            icon="alert-circle-outline"
            label="Students with dues"
            value={String(dueCount)}
            tone={dueCount ? colors.warning : colors.success}
          />
        </View>
        <View style={{ flex: 1 }}>
          <StatTile
            icon="wallet-outline"
            label="Total due"
            value={formatMoney(totalDue)}
            tone={totalDue ? colors.danger : colors.success}
          />
        </View>
      </View>

      <TextField
        icon="search-outline"
        placeholder="Search student"
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
      />
      <View style={[styles.row, { gap: spacing.sm }]}>
        {(
          [
            ['all', 'All'],
            ['due', 'Fees due'],
            ['paid', 'All paid'],
          ] as const
        ).map(([value, label]) => (
          <ChoiceChip
            key={value}
            label={label}
            selected={filter === value}
            onPress={() => setFilter(value)}
          />
        ))}
      </View>

      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : shown.length === 0 ? (
        <EmptyState icon="wallet-outline" title="No students here" />
      ) : (
        <View style={{ gap: spacing.sm }}>
          {shown.map((s) => (
            <Pressable
              key={s.id}
              onPress={() =>
                router.push({ pathname: '/fees/[studentId]', params: { studentId: s.id } })
              }
              accessibilityRole="button"
              accessibilityLabel={`${s.name}, ${s.due > 0 ? `${formatMoney(s.due)} due` : 'all paid'}`}
              style={({ pressed }) => [
                styles.card,
                {
                  ...surfaceCard,
                  gap: spacing.md,
                  borderRadius: radius.lg,
                  backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                },
              ]}
            >
              <Avatar name={s.name} uri={s.avatarUrl} size={46} />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" numberOfLines={1}>
                  {s.name}
                </AppText>
                <AppText variant="caption" muted numberOfLines={1}>
                  {s.batch?.name ?? 'No batch'}
                </AppText>
                <AppText variant="caption" color={s.paidUntil ? colors.success : colors.textMuted}>
                  {statusLine(s)}
                </AppText>
              </View>
              <View
                style={[
                  styles.pill,
                  { backgroundColor: s.due > 0 ? colors.warningSoft : colors.successSoft },
                ]}
              >
                <AppText
                  variant="caption"
                  color={s.due > 0 ? (s.overdue ? colors.danger : colors.warning) : colors.success}
                  style={{ fontWeight: '700' }}
                >
                  {s.due > 0 ? `${formatMoney(s.due)} due` : 'Paid'}
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, padding: 12 },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
});
