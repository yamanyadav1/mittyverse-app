import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  ChoiceChip,
  LoadingView,
  Screen,
  ScreenHeader,
  TextField,
} from '@/components/ui';
import { useLessons } from '@/features/lessons/lessons.api';
import { useCreateTask } from '@/features/tasks/tasks.api';
import { useAppTheme } from '@/theme';
import { formatDate } from '@/utils/format';
import { dmyToIso, maskDate } from '@/utils/maskInput';

/** Mentors add homework to a session; students do it at home and send proof. */
export default function NewTaskScreen() {
  const params = useLocalSearchParams<{ lessonId?: string }>();
  const { spacing } = useAppTheme();
  const lessons = useLessons();
  const create = useCreateTask();
  const [lessonId, setLessonId] = useState(params.lessonId);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [due, setDue] = useState('');

  const recent = (lessons.data ?? []).slice(0, 12);
  const chosen = lessonId ?? recent[0]?.id;
  const dueIso = due ? dmyToIso(due) : null;
  const dueError = due && !dueIso ? 'Enter a real date as DD/MM/YYYY' : undefined;
  const canSave = !!chosen && title.trim().length >= 2 && !dueError;

  const save = () =>
    create.mutate(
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
            title="Add task"
            size="lg"
            disabled={!canSave}
            loading={create.isPending}
            onPress={save}
          />
        }
      >
        <ScreenHeader
          back
          title="New Task"
          subtitle="Students do it at home and send a photo or video as proof."
        />

        <AppText variant="label">Session</AppText>
        {lessons.isPending ? (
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
