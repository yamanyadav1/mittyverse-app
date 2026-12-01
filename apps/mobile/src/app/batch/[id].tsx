import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, View } from 'react-native';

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
import {
  useBatches,
  useBatchStudents,
  useMoveStudent,
  useStudents,
} from '@/features/users/users.api';
import { surfaceCard, useAppTheme } from '@/theme';
import type { StudentListItem } from '@/types/models';

function confirmRemove(name: string, batch: string, onYes: () => void) {
  const message = `${name} will no longer be in ${batch}. You can add them again any time.`;
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(message)) onYes();
    return;
  }
  Alert.alert(`Remove ${name}?`, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: onYes },
  ]);
}

/** One row: student, and an Add or Remove button on the right. */
function StudentRow({
  student,
  hint,
  action,
  busy,
  onAction,
  last,
}: {
  student: StudentListItem;
  hint: string;
  action: 'add' | 'remove';
  busy: boolean;
  onAction: () => void;
  last: boolean;
}) {
  const { colors, spacing, radius } = useAppTheme();
  const add = action === 'add';
  return (
    <View
      style={[
        styles.row,
        { gap: spacing.md },
        !last && { borderBottomWidth: 1, borderBottomColor: colors.border },
      ]}
    >
      <Pressable
        onPress={() => router.push({ pathname: '/users/[id]', params: { id: student.id } })}
        accessibilityRole="button"
        accessibilityLabel={`Open ${student.name}'s profile`}
        style={[styles.main, { gap: spacing.md }]}
      >
        <Avatar name={student.name} uri={student.avatarUrl} size={40} />
        <View style={{ flex: 1 }}>
          <AppText variant="label" numberOfLines={1}>
            {student.name}
          </AppText>
          <AppText variant="caption" muted numberOfLines={1}>
            {hint}
          </AppText>
        </View>
      </Pressable>
      <Pressable
        onPress={onAction}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={`${add ? 'Add' : 'Remove'} ${student.name}`}
        style={({ pressed }) => [
          styles.action,
          {
            borderRadius: radius.pill,
            backgroundColor: add ? colors.primary : colors.surface,
            borderColor: add ? colors.primary : colors.dangerSoft,
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        {busy ? (
          <ActivityIndicator size="small" color={add ? colors.onPrimary : colors.danger} />
        ) : (
          <>
            <Ionicons
              name={add ? 'person-add-outline' : 'remove-circle-outline'}
              size={16}
              color={add ? colors.onPrimary : colors.danger}
            />
            <AppText variant="label" color={add ? colors.onPrimary : colors.danger}>
              {add ? 'Add' : 'Remove'}
            </AppText>
          </>
        )}
      </Pressable>
    </View>
  );
}

/** A batch: its students, and adding any student straight into it. */
export default function BatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing, radius } = useAppTheme();
  const batches = useBatches();
  const batch = batches.data?.find((b) => b.id === id);
  const members = useBatchStudents(id);
  const [search, setSearch] = useState('');
  const query = useDeferredValue(search.trim());
  const candidates = useStudents(query);
  const move = useMoveStudent();

  const memberIds = new Set((members.data ?? []).map((s) => s.id));
  const toAdd = (candidates.data ?? []).filter((s) => !memberIds.has(s.id));
  const batchName = batch?.name ?? 'this batch';
  const busyId = move.isPending ? move.variables?.studentId : undefined;

  const run = (studentId: string, batchId: string | null) =>
    move.mutate(
      { studentId, batchId },
      { onError: (e) => Alert.alert('Could not update', e.message) },
    );

  const card = [
    styles.card,
    { ...surfaceCard, borderRadius: radius.lg, paddingHorizontal: spacing.md },
  ];

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void members.refetch()}
      refreshing={members.isRefetching}
    >
      <ScreenHeader
        back
        title={batch?.name ?? 'Batch'}
        subtitle={members.data ? `${members.data.length} students` : undefined}
      />

      <View style={{ gap: spacing.sm }}>
        <AppText variant="overline" muted>
          Add students
        </AppText>
        <TextField
          icon="search-outline"
          placeholder="Search a student by name or email"
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
        />
        {candidates.isPending ? (
          <LoadingView />
        ) : toAdd.length ? (
          <View style={card}>
            {toAdd.slice(0, query ? 30 : 8).map((s, i, list) => (
              <StudentRow
                key={s.id}
                student={s}
                hint={s.batch ? `Now in ${s.batch.name}` : 'No batch yet'}
                action="add"
                busy={busyId === s.id}
                onAction={() => run(s.id, id)}
                last={i === list.length - 1}
              />
            ))}
          </View>
        ) : (
          <AppText muted>
            {query ? 'No other students match.' : 'Every student is already in this batch.'}
          </AppText>
        )}
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="overline" muted>
          In this batch
        </AppText>
        {members.isPending ? (
          <LoadingView />
        ) : members.isError ? (
          <ErrorView error={members.error} onRetry={() => void members.refetch()} />
        ) : members.data.length ? (
          <View style={card}>
            {members.data.map((s, i) => (
              <StudentRow
                key={s.id}
                student={s}
                hint={s.email}
                action="remove"
                busy={busyId === s.id}
                onAction={() => confirmRemove(s.name, batchName, () => run(s.id, null))}
                last={i === members.data.length - 1}
              />
            ))}
          </View>
        ) : (
          <EmptyState
            icon="people-outline"
            title="No students yet"
            message="Search above and tap Add to put students in this batch."
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: 8 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    minWidth: 92,
    minHeight: 40,
    paddingHorizontal: 12,
  },
});
