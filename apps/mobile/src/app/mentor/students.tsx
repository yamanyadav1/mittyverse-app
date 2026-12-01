import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  ChoiceChip,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  TextField,
} from '@/components/ui';
import { AppBar } from '@/features/home/HomeParts';
import { useBatches, useStudents } from '@/features/users/users.api';
import { useResponsive } from '@/hooks/useResponsive';
import { surfaceCard, useAppTheme } from '@/theme';

export default function MentorStudents() {
  const { colors, spacing, radius } = useAppTheme();
  const { cardColumns } = useResponsive();
  const [search, setSearch] = useState('');
  const q = useStudents(useDeferredValue(search.trim()));
  const batches = useBatches();
  // 'ALL', a batch id, or 'NONE' for students without a batch.
  const [batch, setBatch] = useState<string>('ALL');
  const all = q.data ?? [];
  const unassigned = all.some((s) => !s.batch);
  const shown =
    batch === 'ALL'
      ? all
      : all.filter((s) => (batch === 'NONE' ? !s.batch : s.batch?.id === batch));
  const filters = [
    { id: 'ALL', label: `All (${all.length})` },
    ...(batches.data ?? []).map((b) => ({
      id: b.id,
      label: `${b.name} (${all.filter((s) => s.batch?.id === b.id).length})`,
    })),
    ...(unassigned ? [{ id: 'NONE', label: 'No batch' }] : []),
  ];

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
      header={<AppBar title="Students" />}
    >
      <AppText variant="display">Students</AppText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, marginHorizontal: -spacing.md }}
        contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.md }}
      >
        {filters.map((f) => (
          <ChoiceChip
            key={f.id}
            label={f.label}
            selected={batch === f.id}
            onPress={() => setBatch(f.id)}
          />
        ))}
      </ScrollView>
      <TextField
        icon="search-outline"
        placeholder="Search by name or email"
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
      />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : shown.length === 0 ? (
        <EmptyState icon="search-outline" title="No students found" />
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {shown.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => router.push({ pathname: '/users/[id]', params: { id: s.id } })}
              style={({ pressed }) => [
                styles.row,
                {
                  width: cardColumns > 1 ? `${100 / cardColumns - 1}%` : '100%',
                  ...surfaceCard,
                  borderRadius: radius.lg,
                  backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                  gap: spacing.md,
                },
              ]}
            >
              <Avatar name={s.name} uri={s.avatarUrl} size={44} />
              <View style={{ flex: 1 }}>
                <AppText variant="label">{s.name}</AppText>
                <AppText variant="caption" muted numberOfLines={1}>
                  {s.batch?.name ?? s.email}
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
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, padding: 12, minHeight: 68 },
});
