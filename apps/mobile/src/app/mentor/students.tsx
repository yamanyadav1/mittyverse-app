import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
  TextField,
} from '@/components/ui';
import { useStudents } from '@/features/users/users.api';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppTheme } from '@/theme';

export default function MentorStudents() {
  const { colors, spacing, radius } = useAppTheme();
  const { cardColumns } = useResponsive();
  const [search, setSearch] = useState('');
  const q = useStudents(useDeferredValue(search.trim()));

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
    >
      <ScreenHeader overline="Makerspace" title="Students" />
      <TextField
        label="Search"
        placeholder="Naam ya email"
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
      />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : q.data.length === 0 ? (
        <EmptyState icon="search-outline" title="Koi student nahi mila" />
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {q.data.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => router.push({ pathname: '/users/[id]', params: { id: s.id } })}
              style={({ pressed }) => [
                styles.row,
                {
                  width: cardColumns > 1 ? `${100 / cardColumns - 1}%` : '100%',
                  borderColor: colors.border,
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
