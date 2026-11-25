import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import {
  AppText,
  Avatar,
  Button,
  Chip,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
  SectionHeader,
} from '@/components/ui';
import { attendanceChip } from '@/features/attendance/attendance.ui';
import { useRole } from '@/features/auth';
import { TaskChecklist } from '@/features/lessons/TaskChecklist';
import { useLesson } from '@/features/lessons/lessons.api';
import { VideoItem } from '@/features/videos/VideoItem';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppTheme } from '@/theme';
import { formatDate } from '@/utils/format';

export default function LessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { spacing } = useAppTheme();
  const { isTablet } = useResponsive();
  const role = useRole();
  const q = useLesson(id);

  if (q.isPending) return <LoadingView />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => void q.refetch()} />;
  const lesson = q.data;
  const chip = attendanceChip(lesson.myAttendance);

  const addVideo = () => router.push({ pathname: '/videos/new', params: { lessonId: lesson.id } });

  return (
    <Screen scroll style={{ gap: spacing.lg }}>
      <ScreenHeader
        back
        overline={formatDate(lesson.date, { weekday: 'long' })}
        title={lesson.title}
      />

      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' }}
      >
        <Avatar name={lesson.mentor.name} uri={lesson.mentor.avatarUrl} size={32} />
        <AppText variant="label">{lesson.mentor.name}</AppText>
        {chip ? <Chip {...chip} /> : null}
      </View>

      <View style={{ flexDirection: isTablet ? 'row' : 'column', gap: spacing.xl }}>
        <View style={{ flex: 1, gap: spacing.md }}>
          {lesson.tasks.length ? (
            <>
              <SectionHeader title="Tasks" />
              <TaskChecklist
                lessonId={lesson.id}
                tasks={lesson.tasks}
                mode={role === 'STUDENT' ? 'student' : 'mentor'}
              />
            </>
          ) : null}
          <SectionHeader title="What we did" />
          <AppText>{lesson.content ?? lesson.summary}</AppText>
          {lesson.topics.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {lesson.topics.map((t) => (
                <Chip key={t} label={t} tone="primary" />
              ))}
            </View>
          ) : null}
        </View>

        <View style={{ flex: isTablet ? 1.2 : undefined, gap: spacing.md }}>
          <SectionHeader
            title={`Videos (${lesson.videos.length})`}
            actionLabel={role === 'MENTOR' ? 'Add' : undefined}
            onAction={addVideo}
          />
          {lesson.videos.length ? (
            lesson.videos.map((v) => <VideoItem key={v.id} video={v} />)
          ) : role === 'MENTOR' ? (
            <Button
              title="Add video"
              icon="videocam-outline"
              variant="outline"
              onPress={addVideo}
            />
          ) : (
            <AppText muted>No videos for this class yet.</AppText>
          )}
        </View>
      </View>
    </Screen>
  );
}
