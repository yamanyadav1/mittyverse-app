import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/theme';
import type { LessonTask } from '@/types/models';

interface TaskChecklistProps {
  tasks: LessonTask[];
  /** Smaller text and rows, for tight spaces like the home screen. */
  compact?: boolean;
}

/** The class's tasks as a plain list (read-only: nothing to tick). */
export function TaskChecklist({ tasks, compact }: TaskChecklistProps) {
  const { colors, spacing } = useAppTheme();
  return (
    <View style={{ gap: compact ? 6 : 10 }}>
      {tasks.map((task) => (
        <View key={task.id} style={[styles.row, { gap: compact ? spacing.sm : spacing.md }]}>
          <View style={[styles.dot, { backgroundColor: colors.primary }]} />
          <AppText style={{ flex: 1, fontSize: compact ? 13 : 15, lineHeight: compact ? 18 : 21 }}>
            {task.title}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  dot: { width: 7, height: 7, borderRadius: 4, marginTop: 7 },
});
