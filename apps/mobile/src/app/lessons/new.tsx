import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
  SegmentedControl,
  TextField,
} from '@/components/ui';
import { SubjectPicker } from '@/features/lessons/SubjectPicker';
import { TimeField, to24Hour, type ClockTime } from '@/features/lessons/TimeField';
import type { LessonDetail } from '@/types/models';
import { lessonCover } from '@/features/lessons/lessonCover';
import { subjectsLabel } from '@/features/lessons/subjects';
import { useCreateLesson, useLesson, useUpdateLesson } from '@/features/lessons/lessons.api';
import { useAppTheme } from '@/theme';
import { formatDate, shiftDate, toIsoDate } from '@/utils/format';

type Day = 'today' | 'yesterday';

/** Local date + 12-hour time -> Date; undefined when empty, null when invalid. */
function toDateTime(date: string, time: ClockTime) {
  const t = to24Hour(time);
  if (!t) return t;
  const [y, mo, d] = date.split('-').map(Number);
  return new Date(y!, mo! - 1, d, t.hours, t.minutes);
}

/** Saved class time -> what the 12-hour field shows ("4:30" + PM). */
function toClock(iso?: string | null): ClockTime {
  if (!iso) return { text: '', period: 'PM' };
  const d = new Date(iso);
  const h = d.getHours();
  return {
    text: `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`,
    period: h >= 12 ? 'PM' : 'AM',
  };
}

/** New session, or `?id=` to edit one (mentors and the admin). */
export default function LessonFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const q = useLesson(id ?? '');
  if (!id) return <LessonForm />;
  if (q.isPending) return <LoadingView />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => void q.refetch()} />;
  return <LessonForm initial={q.data} />;
}

/** Mentor posts "today's work". Date defaults to today, so it's usually just 2 fields. */
function LessonForm({ initial }: { initial?: LessonDetail }) {
  const { spacing, radius, colors } = useAppTheme();
  const create = useCreateLesson();
  const update = useUpdateLesson(initial?.id ?? '');
  const editing = !!initial;
  const [day, setDay] = useState<Day>('today');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [summary, setSummary] = useState(initial?.summary ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [topics, setTopics] = useState(initial?.topics.join(', ') ?? '');
  const [subjects, setSubjects] = useState<string[]>(
    initial?.subjects?.length ? initial.subjects : initial?.subject ? [initial.subject] : [],
  );
  const [tasks, setTasks] = useState('');
  const [startTime, setStartTime] = useState<ClockTime>(toClock(initial?.startsAt));
  const [endTime, setEndTime] = useState<ClockTime>(toClock(initial?.endsAt));

  const today = toIsoDate(new Date());
  const lessonDate = initial
    ? initial.date.slice(0, 10)
    : day === 'today'
      ? today
      : shiftDate(today, -1);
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

  const saveChanges = () =>
    update.mutate(
      {
        startsAt: startsAt?.toISOString(),
        endsAt: endsAt?.toISOString(),
        title: title.trim(),
        summary: summary.trim(),
        content: content.trim(),
        topics: topicList,
        subjects: subjects.map((s) => s.trim()).filter(Boolean),
      },
      {
        onSuccess: () => router.back(),
        onError: (e) => Alert.alert('Save failed', e.message),
      },
    );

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
        <ScreenHeader
          back
          title={editing ? 'Edit Session' : "Post Today's Work"}
          subtitle={editing ? formatDate(lessonDate, { weekday: 'long' }) : undefined}
        />
        {editing ? null : (
          <SegmentedControl
            options={[
              { value: 'today', label: 'Today' },
              { value: 'yesterday', label: 'Yesterday' },
            ]}
            value={day}
            onChange={setDay}
          />
        )}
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
        {editing ? null : (
          <TextField
            label="Tasks for students (optional)"
            placeholder={
              'Watch the class recording\nFinish the wiring\nUpload a photo of your build'
            }
            hint="One task per line. Shown to students on their Home screen."
            multiline
            value={tasks}
            onChangeText={setTasks}
          />
        )}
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
        {editing ? (
          <Button
            title="Save changes"
            size="lg"
            disabled={!canSave}
            loading={update.isPending}
            onPress={saveChanges}
          />
        ) : (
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
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  preview: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, padding: 10 },
  previewImg: { width: 96, height: 72 },
});
