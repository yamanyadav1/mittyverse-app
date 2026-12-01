import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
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
  TextField,
} from '@/components/ui';
import {
  ROLE_LABEL,
  useAdminPeople,
  type AdminPerson,
  type PersonRole,
} from '@/features/admin/admin.api';
import { surfaceCard, useAppTheme } from '@/theme';

const FILTERS: { value: PersonRole | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Everyone' },
  { value: 'STUDENT', label: 'Students' },
  { value: 'MENTOR', label: 'Mentors' },
  { value: 'PARENT', label: 'Parents' },
];

function detailLine(p: AdminPerson) {
  if (p.role === 'STUDENT')
    return `${p.batch?.name ?? 'No batch'} · ${p._count.parents} parent${p._count.parents === 1 ? '' : 's'}`;
  if (p.role === 'MENTOR') return `${p._count.lessons} sessions posted`;
  return `${p._count.children} ${p._count.children === 1 ? 'child' : 'children'} linked`;
}

/** Admin: every student, mentor and parent; tap anyone to see everything about them. */
export default function AdminPeople() {
  const params = useLocalSearchParams<{ role?: PersonRole }>();
  const { colors, spacing, radius } = useAppTheme();
  const [role, setRole] = useState<PersonRole | 'ALL'>(params.role ?? 'ALL');
  const [search, setSearch] = useState('');
  const q = useAdminPeople(role, useDeferredValue(search.trim()));

  // Opening the tab from a dashboard tile (?role=...) switches the filter.
  const [lastParam, setLastParam] = useState(params.role);
  if (params.role !== lastParam) {
    setLastParam(params.role);
    if (params.role) setRole(params.role);
  }

  const tone: Record<PersonRole, { fg: string; bg: string }> = {
    STUDENT: { fg: colors.primary, bg: colors.primarySoft },
    MENTOR: { fg: colors.success, bg: colors.successSoft },
    PARENT: { fg: colors.warning, bg: colors.warningSoft },
  };

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
    >
      <ScreenHeader
        title="People"
        subtitle={
          q.data
            ? `${q.data.length} ${role === 'ALL' ? 'people' : FILTERS.find((f) => f.value === role)!.label.toLowerCase()}`
            : undefined
        }
      />
      <TextField
        icon="search-outline"
        placeholder="Search by name or email"
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
      />
      <View style={[styles.wrap, { gap: spacing.sm }]}>
        {FILTERS.map((f) => (
          <ChoiceChip
            key={f.value}
            label={f.label}
            selected={role === f.value}
            onPress={() => setRole(f.value)}
          />
        ))}
      </View>

      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : q.data.length ? (
        <View style={{ gap: spacing.sm }}>
          {q.data.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => router.push({ pathname: '/people/[id]', params: { id: p.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${p.name}, ${ROLE_LABEL[p.role]}`}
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
              <Avatar name={p.name} uri={p.avatarUrl} size={44} />
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="label" numberOfLines={1}>
                  {p.name}
                </AppText>
                <AppText variant="caption" muted numberOfLines={1}>
                  {p.email}
                </AppText>
                <AppText variant="caption" numberOfLines={1}>
                  {detailLine(p)}
                </AppText>
              </View>
              <View style={[styles.pill, { backgroundColor: tone[p.role].bg }]}>
                <AppText variant="caption" color={tone[p.role].fg} style={{ fontWeight: '700' }}>
                  {ROLE_LABEL[p.role]}
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      ) : (
        <EmptyState icon="search-outline" title="No one found" />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, padding: 12 },
  pill: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
});
