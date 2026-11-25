import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/theme';
import type { LessonTask } from '@/types/models';

import { useSetTaskDone } from './lessons.api';

interface TaskChecklistProps {
  lessonId: string;
  tasks: LessonTask[];
  /** Students can tick tasks; mentors see how many students finished each one. */
  mode: 'student' | 'mentor';
  /** Smaller text and rows, for tight spaces like the home screen. */
  compact?: boolean;
}

/** Lesson to-do list: tap a row to tick it off. */
export function TaskChecklist({ lessonId, tasks, mode, compact }: TaskChecklistProps) {
  const { colors, spacing } = useAppTheme();
  const setDone = useSetTaskDone();

  return (
    <View style={{ gap: 2 }}>
      {tasks.map((task) => {
        const done = mode === 'student' && task.done;
        return (
          <Pressable
            key={task.id}
            disabled={mode !== 'student'}
            onPress={() => setDone.mutate({ taskId: task.id, done: !task.done, lessonId })}
            accessibilityRole={mode === 'student' ? 'checkbox' : 'text'}
            accessibilityState={{ checked: done }}
            accessibilityLabel={task.title}
            style={({ pressed }) => [
              styles.row,
              { gap: compact ? spacing.sm : spacing.md, opacity: pressed ? 0.6 : 1 },
              compact && { minHeight: 34 },
            ]}
          >
            {mode === 'student' ? (
              <View
                style={[
                  styles.box,
                  {
                    borderColor: done ? colors.primary : colors.textMuted,
                    backgroundColor: done ? colors.primary : colors.surface,
                  },
                ]}
              >
                {done ? <Ionicons name="checkmark" size={16} color={colors.onPrimary} /> : null}
              </View>
            ) : (
              <Ionicons name="list-outline" size={20} color={colors.primary} />
            )}
            <AppText
              style={[
                { flex: 1, fontSize: compact ? 13 : 15, lineHeight: compact ? 18 : 21 },
                done && { textDecorationLine: 'line-through', color: colors.textMuted },
              ]}
            >
              {task.title}
            </AppText>
            {mode === 'mentor' ? (
              <AppText variant="caption" muted>
                {task.doneCount} done
              </AppText>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
