import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
  SectionHeader,
  TextField,
} from '@/components/ui';
import { useBatches, useCreateBatch } from '@/features/users/users.api';
import { surfaceCard, useAppTheme } from '@/theme';

/** Mentors create batches here; open a batch to see and add its students. */
export default function BatchesScreen() {
  const { colors, spacing, radius } = useAppTheme();
  const batches = useBatches();
  const create = useCreateBatch();
  const [name, setName] = useState('');

  const add = () =>
    create.mutate(name.trim(), {
      onSuccess: () => setName(''),
      onError: (e) => Alert.alert('Could not create batch', e.message),
    });

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void batches.refetch()}
      refreshing={batches.isRefetching}
    >
      <ScreenHeader back title="Batches" />

      <View style={{ gap: spacing.sm }}>
        <TextField
          icon="layers-outline"
          placeholder="New batch name, e.g. Robotics – B3"
          value={name}
          onChangeText={setName}
          returnKeyType="done"
          onSubmitEditing={() => name.trim().length >= 2 && add()}
        />
        <Button
          title="Create Batch"
          icon="add"
          disabled={name.trim().length < 2}
          loading={create.isPending}
          onPress={add}
        />
      </View>

      <SectionHeader title="All Batches" />
      {batches.isPending ? (
        <LoadingView />
      ) : batches.isError ? (
        <ErrorView error={batches.error} onRetry={() => void batches.refetch()} />
      ) : batches.data.length ? (
        <View
          style={[
            styles.list,
            { ...surfaceCard, borderRadius: radius.lg, paddingHorizontal: spacing.md },
          ]}
        >
          {batches.data.map((b, i) => (
            <Pressable
              key={b.id}
              onPress={() => router.push({ pathname: '/batch/[id]', params: { id: b.id } })}
              accessibilityRole="button"
              accessibilityLabel={`Open ${b.name}`}
              style={[
                styles.row,
                { gap: spacing.md },
                i < batches.data.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                },
              ]}
            >
              <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="layers" size={18} color={colors.primary} />
              </View>
              <AppText variant="label" style={{ flex: 1 }}>
                {b.name}
              </AppText>
              <AppText variant="caption" muted>
                {b._count?.students ?? 0} students
              </AppText>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      ) : (
        <EmptyState
          icon="layers-outline"
          title="No batches yet"
          message="Create your first batch, then open it to add students."
        />
      )}
      <AppText variant="caption" muted>
        Tap a batch to see its students and add new ones.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  icon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
