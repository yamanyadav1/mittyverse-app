import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  ChoiceChip,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
} from '@/components/ui';
import { useRole } from '@/features/auth';
import { ChildSwitcher } from '@/features/parents/ChildSwitcher';
import { openTask, useTasks } from '@/features/tasks/tasks.api';
import { surfaceCard, useAppTheme } from '@/theme';
import type { TaskItem } from '@/types/models';
import { formatDate } from '@/utils/format';

type Filter = 'all' | 'todo' | 'done';

/** One row: title, session, due date and status for the viewer. */
function TaskCard({ task, mentor }: { task: TaskItem; mentor: boolean }) {
  const { colors, spacing, radius } = useAppTheme();
  const overdue = !!task.dueDate && new Date(task.dueDate) < new Date();
  const status = mentor
    ? task.toReview
      ? { label: `${task.toReview} to check`, fg: colors.warning, bg: colors.warningSoft }
      : {
          label: `${task.submitted ?? 0} submitted`,
          fg: task.submitted ? colors.success : colors.textMuted,
          bg: task.submitted ? colors.successSoft : colors.surfaceAlt,
        }
    : task.mySubmission?.status === 'REVIEWED'
      ? { label: 'Checked', fg: colors.success, bg: colors.successSoft }
      : task.mySubmission
        ? { label: 'Submitted', fg: colors.primary, bg: colors.primarySoft }
        : {
            label: overdue ? 'Late' : 'To do',
            fg: overdue ? colors.danger : colors.warning,
            bg: overdue ? colors.dangerSoft : colors.warningSoft,
          };

  return (
    <Pressable
      onPress={() => router.push(openTask(task.id))}
      accessibilityRole="button"
      accessibilityLabel={`${task.title}, ${status.label}`}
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
      <View style={[styles.icon, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
        <Ionicons name="clipboard-outline" size={20} color={colors.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="label" numberOfLines={2}>
          {task.title}
        </AppText>
        <AppText variant="caption" muted numberOfLines={1}>
          {task.lesson.title} · {formatDate(task.lesson.date)}
        </AppText>
        {task.dueDate ? (
          <AppText variant="caption" color={overdue ? colors.danger : colors.textMuted}>
            Due {formatDate(task.dueDate, { timeZone: undefined })}
          </AppText>
        ) : null}
      </View>
      <View style={[styles.pill, { backgroundColor: status.bg }]}>
        <AppText variant="caption" color={status.fg} style={{ fontWeight: '700' }}>
          {status.label}
        </AppText>
      </View>
    </Pressable>
  );
}

/**
 * Tasks (homework) from sessions. Students hand in proof; mentors add tasks and check
 * submissions; parents follow their child's.
 */
export default function TasksScreen() {
  const { spacing } = useAppTheme();
  const role = useRole();
  const mentor = role === 'MENTOR';
  const q = useTasks();
  const [filter, setFilter] = useState<Filter>('all');

  const all = q.data ?? [];
  const isDone = (t: TaskItem) => (mentor ? !t.toReview : !!t.mySubmission);
  const shown = all.filter((t) =>
    filter === 'todo' ? !isDone(t) : filter === 'done' ? isDone(t) : true,
  );
  const todo = all.filter((t) => !isDone(t)).length;

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
    >
      <ScreenHeader
        back
        title={mentor ? 'Tasks' : role === 'PARENT' ? 'Tasks' : 'My Tasks'}
        subtitle={
          mentor
            ? 'Homework from your sessions and students’ proof'
            : 'Homework from your sessions: do it and send proof'
        }
      />
      <ChildSwitcher />
      {mentor ? (
        <Button title="New task" icon="add" size="lg" onPress={() => router.push('/tasks/new')} />
      ) : null}

      <View style={[styles.row, { gap: spacing.sm }]}>
        {(
          [
            ['all', 'All'],
            ['todo', mentor ? `To check (${todo})` : `To do (${todo})`],
            ['done', mentor ? 'Checked' : 'Submitted'],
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
      ) : shown.length ? (
        <View style={{ gap: spacing.sm }}>
          {shown.map((t) => (
            <TaskCard key={t.id} task={t} mentor={mentor} />
          ))}
        </View>
      ) : (
        <EmptyState
          icon="clipboard-outline"
          title={filter === 'all' ? 'No tasks yet' : 'Nothing here'}
          message={
            mentor
              ? 'Add a task to a session for students to do at home.'
              : 'Tasks from your mentor will show here.'
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, padding: 12 },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
});
