import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Screen,
  ScreenHeader,
  SegmentedControl,
  TextField,
} from '@/components/ui';
import { SubjectPicker } from '@/features/lessons/SubjectPicker';
import { lessonCover } from '@/features/lessons/lessonCover';
import { subjectLabel } from '@/features/lessons/subjects';
import { useCreateLesson } from '@/features/lessons/lessons.api';
import { useAppTheme } from '@/theme';
import { shiftDate, toIsoDate } from '@/utils/format';
import { maskTime } from '@/utils/maskInput';

type Day = 'today' | 'yesterday';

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
  const { spacing, radius, colors } = useAppTheme();
  const create = useCreateLesson();
  const [day, setDay] = useState<Day>('today');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [topics, setTopics] = useState('');
  const [subject, setSubject] = useState<string>();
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
  const topicList = topics
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  const cover = lessonCover({ id: 'new', title, topics: topicList, summary, subject });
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
        topics: topicList,
        subject: subject?.trim() || undefined,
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
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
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
              onChangeText={(t) => setStartTime((prev) => maskTime(t, prev))}
            />
          </View>
          <View style={{ flex: 1 }}>
            <TextField
              label="Ends at"
              icon="time-outline"
              placeholder="19:00"
              keyboardType="numbers-and-punctuation"
              value={endTime}
              onChangeText={(t) => setEndTime((prev) => maskTime(t, prev))}
              error={timeError}
            />
          </View>
        </View>
        <SubjectPicker value={subject} onChange={setSubject} />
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
          hint="One task per line. Shown to students on their Home screen."
          multiline
          value={tasks}
          onChangeText={setTasks}
        />
        <View
          style={[
            styles.preview,
            { borderRadius: radius.lg, borderColor: colors.border, gap: spacing.md },
          ]}
        >
          <Image
            source={cover}
            style={[styles.previewImg, { borderRadius: radius.md }]}
            contentFit="cover"
          />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" numberOfLines={2}>
              {title.trim() || 'Your class'}
            </AppText>
            <AppText variant="caption" muted>
              {subjectLabel(subject) ?? 'Class photo'} · shown to students
            </AppText>
          </View>
        </View>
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

const styles = StyleSheet.create({
  preview: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, padding: 10 },
  previewImg: { width: 96, height: 72 },
});
