import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useRole } from '@/features/auth';
import { openTask } from '@/features/tasks/tasks.api';
import { useAppTheme } from '@/theme';
import type { LessonTask } from '@/types/models';

interface TaskChecklistProps {
  tasks: LessonTask[];
  /** Smaller text and rows, for tight spaces like the home screen. */
  compact?: boolean;
}

/** Status for the viewer: mentors see how many handed it in, students their own state. */
function useStatus(task: LessonTask) {
  const { colors } = useAppTheme();
  const role = useRole();
  if (role === 'MENTOR') {
    const n = task.submissionCount ?? 0;
    return {
      label: n ? `${n} submitted` : 'None yet',
      color: n ? colors.primary : colors.textMuted,
    };
  }
  if (task.mySubmission?.status === 'REVIEWED') return { label: 'Checked', color: colors.success };
  if (task.mySubmission) return { label: 'Submitted', color: colors.primary };
  return { label: 'To do', color: colors.warning };
}

function TaskRow({ task, compact }: { task: LessonTask; compact?: boolean }) {
  const { colors, spacing } = useAppTheme();
  const status = useStatus(task);
  return (
    <Pressable
      onPress={() => router.push(openTask(task.id))}
      accessibilityRole="button"
      accessibilityLabel={`${task.title}, ${status.label}`}
      style={({ pressed }) => [
        styles.row,
        { gap: compact ? spacing.sm : spacing.md, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: status.color }]} />
      <AppText style={{ flex: 1, fontSize: compact ? 13 : 15, lineHeight: compact ? 18 : 21 }}>
        {task.title}
      </AppText>
      {!compact ? (
        <AppText variant="caption" color={status.color} style={{ fontWeight: '700' }}>
          {status.label}
        </AppText>
      ) : null}
      <Ionicons name="chevron-forward" size={compact ? 14 : 16} color={colors.textMuted} />
    </Pressable>
  );
}

/** The class's tasks; tap one to see details and hand in (or check) proof. */
export function TaskChecklist({ tasks, compact }: TaskChecklistProps) {
  return (
    <View style={{ gap: compact ? 6 : 12 }}>
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} compact={compact} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
