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
import { TimeField, to24Hour, type ClockTime } from '@/features/lessons/TimeField';
import { lessonCover } from '@/features/lessons/lessonCover';
import { subjectsLabel } from '@/features/lessons/subjects';
import { useCreateLesson } from '@/features/lessons/lessons.api';
import { useAppTheme } from '@/theme';
import { shiftDate, toIsoDate } from '@/utils/format';

type Day = 'today' | 'yesterday';

/** Local date + 12-hour time -> Date; undefined when empty, null when invalid. */
function toDateTime(date: string, time: ClockTime) {
  const t = to24Hour(time);
  if (!t) return t;
  const [y, mo, d] = date.split('-').map(Number);
  return new Date(y!, mo! - 1, d, t.hours, t.minutes);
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
  const [subjects, setSubjects] = useState<string[]>([]);
  const [tasks, setTasks] = useState('');
  const [startTime, setStartTime] = useState<ClockTime>({ text: '', period: 'PM' });
  const [endTime, setEndTime] = useState<ClockTime>({ text: '', period: 'PM' });

  const today = toIsoDate(new Date());
  const lessonDate = day === 'today' ? today : shiftDate(today, -1);
  const startsAt = toDateTime(lessonDate, startTime);
  const endsAt = toDateTime(lessonDate, endTime);
  const badTime = 'Enter a time like 4:30 and pick AM or PM';
  const startError = startsAt === null ? badTime : undefined;
  const endError =
    endsAt === null
      ? badTime
      : startsAt && endsAt && endsAt <= startsAt
        ? 'End time must be after start time'
        : undefined;
  const timeError = startError ?? endError;
  const topicList = topics
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  const cover = lessonCover({ id: 'new', title, topics: topicList, summary, subjects });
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
        subjects: subjects.map((s) => s.trim()).filter(Boolean),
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
        <TimeField label="Starts at" value={startTime} onChange={setStartTime} error={startError} />
        <TimeField label="Ends at" value={endTime} onChange={setEndTime} error={endError} />
        <SubjectPicker value={subjects} onChange={setSubjects} />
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
              {subjectsLabel(subjects) ?? 'Class photo'} · shown to students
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
