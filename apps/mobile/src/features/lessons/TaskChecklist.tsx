import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useRole } from '@/features/auth';
import { openTask } from '@/features/tasks/tasks.api';
import { useAppTheme } from '@/theme';
import type { LessonTask } from '@/types/models';

interface TaskChecklistProps {
  tasks: LessonTask[];
  /** Each task as its own white card (home screen); otherwise plain rows inside a card. */
  cards?: boolean;
  /** Kept for older callers; rows are already compact. */
  compact?: boolean;
}

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Status for the viewer: mentors see how many handed it in, students their own state. */
function useStatus(task: LessonTask): {
  label: string;
  icon: IconName;
  iconColor: string;
  bg: string;
  fg: string;
} {
  const { colors } = useAppTheme();
  const role = useRole();
  if (role === 'MENTOR') {
    const n = task.submissionCount ?? 0;
    return n
      ? {
          label: `${n} submitted`,
          icon: 'people',
          iconColor: colors.primary,
          bg: colors.primarySoft,
          fg: colors.primary,
        }
      : {
          label: 'None yet',
          icon: 'ellipse-outline',
          iconColor: colors.textMuted,
          bg: '#EEEEEE',
          fg: colors.textMuted,
        };
  }
  if (task.mySubmission?.status === 'REVIEWED')
    return {
      label: 'Checked',
      icon: 'checkmark-circle',
      iconColor: colors.primary,
      bg: '#EBDCFF',
      fg: '#260059',
    };
  if (task.mySubmission)
    return {
      label: 'Submitted',
      icon: 'checkmark-done-circle',
      iconColor: '#685393',
      bg: '#EADDFF',
      fg: '#230C4B',
    };
  return {
    label: 'To do',
    icon: 'ellipse-outline',
    iconColor: '#7B7482',
    bg: '#EEEEEE',
    fg: colors.textMuted,
  };
}

function TaskRow({ task, card }: { task: LessonTask; card?: boolean }) {
  const { colors, spacing, radius, shadow } = useAppTheme();
  const status = useStatus(task);
  return (
    <Pressable
      onPress={() => router.push(openTask(task.id))}
      accessibilityRole="button"
      accessibilityLabel={`${task.title}, ${status.label}`}
      style={({ pressed }) => [
        styles.row,
        { gap: spacing.sm },
        card
          ? [
              styles.card,
              {
                borderRadius: radius.lg,
                backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
              },
              shadow.card,
            ]
          : { opacity: pressed ? 0.6 : 1, minHeight: 40 },
      ]}
    >
      <Ionicons name={status.icon} size={22} color={status.iconColor} />
      <AppText variant="label" numberOfLines={2} style={{ flex: 1, fontSize: 15 }}>
        {task.title}
      </AppText>
      <View style={[styles.pill, { backgroundColor: status.bg }]}>
        <AppText variant="caption" color={status.fg} style={{ fontWeight: '600', fontSize: 11 }}>
          {status.label}
        </AppText>
      </View>
    </Pressable>
  );
}

/** The class's tasks; tap one to see details and hand in (or check) proof. */
export function TaskChecklist({ tasks, cards }: TaskChecklistProps) {
  return (
    <View style={{ gap: cards ? 8 : 10 }}>
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} card={cards} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  card: { minHeight: 56, padding: 14 },
  pill: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
});
