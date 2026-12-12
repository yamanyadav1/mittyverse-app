import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  Avatar,
  Button,
  Chip,
  ErrorView,
  LoadingView,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { attendanceChip } from '@/features/attendance/attendance.ui';
import { useRole } from '@/features/auth';
import { LessonReading } from '@/features/learn/LessonReading';
import { TaskChecklist } from '@/features/lessons/TaskChecklist';
import { classState, formatDuration, timeRange } from '@/features/lessons/classTime';
import { lessonCover } from '@/features/lessons/lessonCover';
import { useLesson, useDeleteLesson } from '@/features/lessons/lessons.api';
import { SessionAttendanceCard } from '@/features/lessons/SessionAttendance';
import { VideoActions } from '@/features/videos/VideoActions';
import { openVideo } from '@/features/videos/VideoCard';
import { isExternalVideo, videoThumbnail } from '@/features/videos/videos.api';
import { fonts, surfaceCard, useAppTheme } from '@/theme';
import type { Video } from '@/types/models';
import { formatDate } from '@/utils/format';

const addVideo = (lessonId: string, topic?: string) =>
  router.push({ pathname: '/videos/new', params: { lessonId, ...(topic ? { topic } : {}) } });

function VideoRow({
  video,
  lessonId,
  canEdit,
}: {
  video: Video;
  lessonId: string;
  canEdit: boolean;
}) {
  const { colors, spacing, radius } = useAppTheme();
  const thumb = videoThumbnail(video);
  return (
    <View style={[styles.row, { gap: spacing.sm }]}>
      <Pressable
        onPress={() => openVideo(video)}
        accessibilityRole="button"
        accessibilityLabel={`Play ${video.title}`}
        style={({ pressed }) => [
          styles.row,
          { flex: 1, gap: spacing.md, opacity: pressed ? 0.6 : 1 },
        ]}
      >
        <View style={[styles.thumb, { borderRadius: radius.sm, backgroundColor: colors.primary }]}>
          {thumb ? (
            <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : null}
          <View style={styles.playDot}>
            <Ionicons name="play" size={14} color="#fff" style={{ marginLeft: 2 }} />
          </View>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="label" numberOfLines={2}>
            {video.title}
          </AppText>
          <AppText variant="caption" muted>
            {isExternalVideo(video.url) ? 'YouTube' : 'Video'}
          </AppText>
        </View>
        {canEdit ? null : <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
      </Pressable>
      {canEdit ? <VideoActions video={video} lessonId={lessonId} /> : null}
    </View>
  );
}

/** One topic of the session: tap to open its videos; mentors can add a video to it. */
function TopicCard({
  index,
  title,
  videos,
  lessonId,
  canUpload,
  defaultOpen,
}: {
  index: number;
  title: string;
  videos: Video[];
  lessonId: string;
  canUpload: boolean;
  defaultOpen?: boolean;
}) {
  const { colors, spacing, radius } = useAppTheme();
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <View
      style={[
        styles.card,
        {
          ...surfaceCard,
          borderRadius: radius.lg,
          borderColor: open ? colors.primary : 'transparent',
          padding: spacing.md,
        },
      ]}
    >
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={[styles.row, { gap: spacing.md }]}
      >
        <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
          <AppText variant="label" color={colors.primary}>
            {index}
          </AppText>
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="label" style={{ fontSize: 16 }}>
            {title}
          </AppText>
          <AppText variant="caption" muted>
            {videos.length
              ? `${videos.length} video${videos.length > 1 ? 's' : ''}`
              : 'No videos yet'}
          </AppText>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
      </Pressable>
      {open ? (
        <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
          {videos.map((v) => (
            <VideoRow key={v.id} video={v} lessonId={lessonId} canEdit={canUpload} />
          ))}
          {canUpload ? (
            <Button
              title={`Add video to ${title}`}
              icon="cloud-upload-outline"
              variant="outline"
              onPress={() => addVideo(lessonId, title)}
              style={{ marginTop: spacing.xs }}
            />
          ) : !videos.length ? (
            <AppText muted>Your mentor will add videos for this topic.</AppText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Session page: cover, timing, tasks, and topics that open to show their videos. */
export default function LessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing, radius } = useAppTheme();
  const role = useRole();
  const isMentor = role === 'MENTOR';
  const q = useLesson(id);
  const remove = useDeleteLesson();

  if (q.isPending) return <LoadingView />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => void q.refetch()} />;
  const lesson = q.data;
  const chip = attendanceChip(lesson.myAttendance);
  const state = classState(lesson);
  const range = timeRange(lesson);

  const confirmDelete = () => {
    const run = () =>
      remove.mutate(lesson.id, {
        onSuccess: () => (router.canGoBack() ? router.back() : router.replace('/')),
        onError: (e) => Alert.alert('Delete failed', e.message),
      });
    const message =
      'Its videos, tasks and students’ task submissions will be removed too. This cannot be undone.';
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`Delete "${lesson.title}"? ${message}`)) run();
      return;
    }
    Alert.alert(`Delete "${lesson.title}"?`, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: run },
    ]);
  };

  const byTopic = new Map(lesson.topics.map((t) => [t, [] as Video[]]));
  const other: Video[] = [];
  for (const v of lesson.videos) {
    const bucket = v.topic ? byTopic.get(v.topic) : undefined;
    (bucket ?? other).push(v);
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen scroll edges={['left', 'right']} style={{ paddingTop: 0, gap: spacing.lg }}>
        {/* Cover */}
        <View style={[styles.hero, { marginHorizontal: -spacing.md }]}>
          <Image source={lessonCover(lesson)} style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient
            colors={['rgba(24,10,48,0.35)', 'rgba(24,10,48,0.92)']}
            style={StyleSheet.absoluteFill}
          />
          <SafeAreaView edges={['top']} style={styles.heroInner}>
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={styles.back}
            >
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </Pressable>
            <View style={{ flex: 1 }} />
            {state.kind === 'live' ? (
              <View style={[styles.livePill, { backgroundColor: '#fff' }]}>
                <View style={[styles.liveDot, { backgroundColor: colors.danger }]} />
                <AppText variant="caption" color={colors.danger} style={{ fontWeight: '800' }}>
                  Live Now
                </AppText>
              </View>
            ) : null}
            <AppText variant="overline" color="rgba(255,255,255,0.8)" style={{ marginTop: 8 }}>
              {formatDate(lesson.date, { weekday: 'long' })}
              {range ? ` · ${range}` : ''}
            </AppText>
            <AppText
              color="#fff"
              style={{ fontFamily: fonts.display, fontWeight: '700', fontSize: 28, lineHeight: 33 }}
            >
              {lesson.title}
            </AppText>
            <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.sm }]}>
              <Avatar name={lesson.mentor.name} uri={lesson.mentor.avatarUrl} size={30} />
              <AppText color="#fff" variant="label">
                {lesson.mentor.name}
              </AppText>
              {chip ? <Chip {...chip} /> : null}
            </View>
          </SafeAreaView>
        </View>

        {state.kind === 'live' ? (
          <View style={{ gap: 6 }}>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <AppText variant="caption" muted>
                {formatDuration(state.elapsedMin)} elapsed · {formatDuration(state.remainingMin)}{' '}
                remaining
              </AppText>
              <AppText variant="caption" muted>
                {Math.round(state.progress * 100)}%
              </AppText>
            </View>
            <View style={[styles.track, { backgroundColor: colors.primarySoft }]}>
              <View
                style={[
                  styles.fill,
                  { width: `${state.progress * 100}%`, backgroundColor: colors.primary },
                ]}
              />
            </View>
          </View>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <SectionHeader title="What we did" />
          <AppText>{lesson.content || lesson.summary}</AppText>
        </View>

        <LessonReading lesson={lesson} />

        {lesson.attendance ? (
          <SessionAttendanceCard
            lesson={lesson}
            attendance={lesson.attendance}
            isMentor={isMentor}
          />
        ) : null}

        {lesson.tasks.length || isMentor ? (
          <View
            style={[styles.card, { ...surfaceCard, borderRadius: radius.lg, padding: spacing.md }]}
          >
            <SectionHeader
              title="Tasks"
              actionLabel={isMentor ? 'Add task' : undefined}
              onAction={
                isMentor
                  ? () => router.push({ pathname: '/tasks/new', params: { lessonId: lesson.id } })
                  : undefined
              }
            />
            {lesson.tasks.length ? (
              <TaskChecklist tasks={lesson.tasks} />
            ) : (
              <AppText muted>No tasks yet. Add homework for students to do at home.</AppText>
            )}
          </View>
        ) : null}

        {lesson.topics.length ? (
          <View style={{ gap: spacing.sm }}>
            <SectionHeader title="Topics" />
            {lesson.topics.map((t, i) => (
              <TopicCard
                key={t}
                index={i + 1}
                title={t}
                videos={byTopic.get(t) ?? []}
                lessonId={lesson.id}
                canUpload={isMentor}
                defaultOpen={i === 0}
              />
            ))}
          </View>
        ) : null}

        {other.length || isMentor ? (
          <View style={{ gap: spacing.sm }}>
            <SectionHeader
              title={lesson.topics.length ? 'More videos' : 'Session videos'}
              actionLabel={isMentor ? 'Add' : undefined}
              onAction={() => addVideo(lesson.id)}
            />
            {other.length ? (
              other.map((v) => (
                <VideoRow key={v.id} video={v} lessonId={lesson.id} canEdit={isMentor} />
              ))
            ) : (
              <AppText muted>
                {lesson.topics.length
                  ? 'Open a topic above to add its videos.'
                  : 'No videos for this session yet.'}
              </AppText>
            )}
          </View>
        ) : null}
        {isMentor ? (
          <Button
            title="Edit session"
            icon="create-outline"
            variant="outline"
            onPress={() => router.push({ pathname: '/lessons/new', params: { id: lesson.id } })}
          />
        ) : null}
        {isMentor ? (
          <Button
            title="Delete session"
            icon="trash-outline"
            variant="danger"
            loading={remove.isPending}
            onPress={confirmDelete}
          />
        ) : null}
        <View style={{ height: spacing.lg }} />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  hero: { height: 300, overflow: 'hidden' },
  heroInner: { flex: 1, padding: 18 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  card: { borderWidth: 1, gap: 8 },
  badge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    width: 88,
    height: 54,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
