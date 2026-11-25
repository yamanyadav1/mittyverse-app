import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';

import { Button, Screen, ScreenHeader, SegmentedControl, TextField } from '@/components/ui';
import { useCreateLesson } from '@/features/lessons/lessons.api';
import { useAppTheme } from '@/theme';
import { shiftDate, toIsoDate } from '@/utils/format';

type Day = 'today' | 'yesterday';

/** Mentor posts "today's work". Date defaults to today, so it's usually just 2 fields. */
export default function NewLessonScreen() {
  const { spacing } = useAppTheme();
  const create = useCreateLesson();
  const [day, setDay] = useState<Day>('today');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [topics, setTopics] = useState('');
  const [tasks, setTasks] = useState('');

  const today = toIsoDate(new Date());
  const canSave = title.trim().length >= 2 && summary.trim().length >= 2;

  const save = (thenAddVideo: boolean) =>
    create.mutate(
      {
        date: day === 'today' ? today : shiftDate(today, -1),
        title: title.trim(),
        summary: summary.trim(),
        content: content.trim() || undefined,
        topics: topics
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        tasks: tasks
          .split('\n')
          .map((t) => t.trim())
          .filter((t) => t.length >= 2)
          .slice(0, 12),
      },
      {
        onSuccess: (lesson) =>
          thenAddVideo
            ? router.replace({ pathname: '/videos/new', params: { lessonId: lesson.id } })
            : router.back(),
        onError: (e) => Alert.alert('Save failed', e.message),
      },
    );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen scroll style={{ gap: spacing.lg }} edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader back title="Post Today's Work" />
        <SegmentedControl
          options={[
            { value: 'today', label: 'Today' },
            { value: 'yesterday', label: 'Yesterday' },
          ]}
          value={day}
          onChange={setDay}
        />
        <TextField
          label="Title"
          placeholder="e.g. Building a line follower robot"
          value={title}
          onChangeText={setTitle}
        />
        <TextField
          label="Short summary"
          placeholder="What the class did today, in one line"
          value={summary}
          onChangeText={setSummary}
        />
        <TextField
          label="Details (optional)"
          placeholder="Steps, notes, homework..."
          multiline
          value={content}
          onChangeText={setContent}
        />
        <TextField
          label="Topics (optional)"
          placeholder="Arduino, Sensors"
          hint="Separate topics with commas"
          value={topics}
          onChangeText={setTopics}
        />
        <TextField
          label="Tasks for students (optional)"
          placeholder={'Watch the class recording\nFinish the wiring\nUpload a photo of your build'}
          hint="One task per line. Students tick them off on their Home screen."
          multiline
          value={tasks}
          onChangeText={setTasks}
        />
        <View style={{ gap: spacing.sm }}>
          <Button
            title="Save & add video"
            icon="videocam"
            size="lg"
            disabled={!canSave}
            loading={create.isPending}
            onPress={() => save(true)}
          />
          <Button
            title="Save"
            variant="outline"
            disabled={!canSave || create.isPending}
            onPress={() => save(false)}
          />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
