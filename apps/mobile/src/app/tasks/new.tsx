import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  ChoiceChip,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
  TextField,
} from '@/components/ui';
import { useLessons } from '@/features/lessons/lessons.api';
import { useCreateTask, useTask, useUpdateTask } from '@/features/tasks/tasks.api';
import type { TaskDetail } from '@/types/models';
import { useAppTheme } from '@/theme';
import { formatDate } from '@/utils/format';
import { dmyToIso, isoToDmy, maskDate } from '@/utils/maskInput';

/** New task, or `?taskId=` to edit one. */
export default function TaskFormScreen() {
  const { taskId } = useLocalSearchParams<{ taskId?: string }>();
  const q = useTask(taskId);
  if (!taskId) return <TaskForm />;
  if (q.isPending) return <LoadingView />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => void q.refetch()} />;
  return <TaskForm initial={q.data} />;
}

/** Mentors add homework to a session; students do it at home and send proof. */
function TaskForm({ initial }: { initial?: TaskDetail }) {
  const params = useLocalSearchParams<{ lessonId?: string }>();
  const { spacing } = useAppTheme();
  const lessons = useLessons();
  const create = useCreateTask();
  const update = useUpdateTask(initial?.id ?? '');
  const editing = !!initial;
  const [lessonId, setLessonId] = useState(params.lessonId);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [details, setDetails] = useState(initial?.details ?? '');
  const [due, setDue] = useState(isoToDmy(initial?.dueDate));

  const recent = (lessons.data ?? []).slice(0, 12);
  const chosen = lessonId ?? recent[0]?.id;
  const dueIso = due ? dmyToIso(due) : null;
  const dueError = due && !dueIso ? 'Enter a real date as DD/MM/YYYY' : undefined;
  const canSave = (editing || !!chosen) && title.trim().length >= 2 && !dueError;

  const save = () =>
    editing
      ? update.mutate(
          { title: title.trim(), details: details.trim() || null, dueDate: dueIso },
          {
            onSuccess: () => router.back(),
            onError: (e) => Alert.alert('Save failed', e.message),
          },
        )
      : create.mutate(
          {
            lessonId: chosen!,
            title: title.trim(),
            details: details.trim() || undefined,
            dueDate: dueIso,
          },
          {
            onSuccess: () => router.back(),
            onError: (e) => Alert.alert('Save failed', e.message),
          },
        );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen
        scroll
        style={{ gap: spacing.md }}
        edges={['top', 'left', 'right', 'bottom']}
        footer={
          <Button
            title={editing ? 'Save changes' : 'Add task'}
            size="lg"
            disabled={!canSave}
            loading={create.isPending || update.isPending}
            onPress={save}
          />
        }
      >
        <ScreenHeader
          back
          title={editing ? 'Edit Task' : 'New Task'}
          subtitle={
            editing
              ? `${initial.lesson.title} · ${formatDate(initial.lesson.date, { year: undefined })}`
              : 'Students do it at home and send a photo or video as proof.'
          }
        />

        {editing ? null : <AppText variant="label">Session</AppText>}
        {editing ? null : lessons.isPending ? (
          <LoadingView />
        ) : (
          <View style={[styles.wrap, { gap: spacing.sm }]}>
            {recent.map((l) => (
              <ChoiceChip
                key={l.id}
                label={`${l.title} · ${formatDate(l.date, { year: undefined })}`}
                selected={chosen === l.id}
                onPress={() => setLessonId(l.id)}
              />
            ))}
          </View>
        )}

        <TextField
          label="Task"
          placeholder="e.g. Build the LED circuit at home"
          value={title}
          onChangeText={setTitle}
          maxLength={120}
        />
        <TextField
          label="Instructions (optional)"
          placeholder="What to do and what proof to send, e.g. a 10 second video of it working"
          multiline
          value={details}
          onChangeText={setDetails}
          maxLength={2000}
        />
        <TextField
          label="Hand in by (optional)"
          icon="calendar-outline"
          placeholder="DD/MM/YYYY"
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={10}
          value={due}
          onChangeText={(t) => setDue(maskDate(t, due))}
          error={dueError}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
