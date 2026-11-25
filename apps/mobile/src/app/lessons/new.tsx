import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';

import { Button, Screen, ScreenHeader, SegmentedControl, TextField } from '@/components/ui';
import { useCreateLesson } from '@/features/lessons/lessons.api';
import { useAppTheme } from '@/theme';
import { shiftDate, toIsoDate } from '@/utils/format';

type Day = 'today' | 'yesterday';

/** "1630" -> "16:30" while typing. */
const formatTime = (raw: string) => {
  const d = raw.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
};

/** Local date + "HH:MM" -> Date, or undefined when empty/invalid. */
function toDateTime(date: string, time: string) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!m) return undefined;
  const [h, min] = [Number(m[1]), Number(m[2])];
  if (h > 23 || min > 59) return undefined;
  const [y, mo, d] = date.split('-').map(Number);
  return new Date(y!, mo! - 1, d, h, min);
}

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
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  const today = toIsoDate(new Date());
  const lessonDate = day === 'today' ? today : shiftDate(today, -1);
  const startsAt = toDateTime(lessonDate, startTime);
  const endsAt = toDateTime(lessonDate, endTime);
  const timeError =
    (startTime && !startsAt) || (endTime && !endsAt)
      ? 'Use 24-hour time, e.g. 16:30'
      : startsAt && endsAt && endsAt <= startsAt
        ? 'End time must be after start time'
        : undefined;
  const canSave = title.trim().length >= 2 && summary.trim().length >= 2 && !timeError;

  const save = (thenAddVideo: boolean) =>
    create.mutate(
      {
        date: lessonDate,
        startsAt: startsAt?.toISOString(),
        endsAt: endsAt?.toISOString(),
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
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <TextField
              label="Starts at"
              icon="time-outline"
              placeholder="16:00"
              keyboardType="numbers-and-punctuation"
              value={startTime}
              onChangeText={(t) => setStartTime(formatTime(t))}
            />
          </View>
          <View style={{ flex: 1 }}>
            <TextField
              label="Ends at"
              icon="time-outline"
              placeholder="19:00"
              keyboardType="numbers-and-punctuation"
              value={endTime}
              onChangeText={(t) => setEndTime(formatTime(t))}
              error={timeError}
            />
          </View>
        </View>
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
