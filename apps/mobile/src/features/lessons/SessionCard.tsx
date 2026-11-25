import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Chip } from '@/components/ui';
import { useRole } from '@/features/auth';
import { openVideo } from '@/features/videos/VideoCard';
import { isExternalVideo } from '@/features/videos/videos.api';
import { useAppTheme } from '@/theme';
import type { Lesson } from '@/types/models';
import { formatDate } from '@/utils/format';

import { TaskChecklist } from './TaskChecklist';
import { classState } from './classTime';
import { useLesson } from './lessons.api';

type Status = { label: string; color: string; done: boolean };

/** "Completed 🎉" once every task is ticked; otherwise progress or attendance. */
/** Mentors: where the class is in time (Live / Upcoming / Completed / Posted). */
function mentorStatusOf(
  lesson: Lesson,
  colors: { success: string; danger: string; primary: string; textMuted: string },
) {
  const state = classState(lesson);
  if (state.kind === 'live') return { label: 'Live now', color: colors.danger, done: false };
  if (state.kind === 'upcoming') return { label: 'Upcoming', color: colors.primary, done: false };
  if (state.kind === 'ended') return { label: 'Completed', color: colors.success, done: true };
  return { label: 'Posted', color: colors.textMuted, done: true };
}

function statusOf(lesson: Lesson, colors: { success: string; warning: string; textMuted: string }) {
  const total = lesson.tasks.length;
  const done = lesson.tasks.filter((t) => t.done).length;
  if (total && done === total) return { label: 'Completed 🎉', color: colors.success, done: true };
  if (done > 0) return { label: 'In progress', color: colors.warning, done: false };
  if (!total && (lesson.myAttendance === 'PRESENT' || lesson.myAttendance === 'LATE'))
    return { label: 'Attended', color: colors.success, done: true };
  return { label: 'Not started', color: colors.textMuted, done: false };
}

/** Videos load only when the card is opened. */
function SessionVideos({ lessonId }: { lessonId: string }) {
  const { colors, spacing } = useAppTheme();
  const q = useLesson(lessonId);
  if (q.isPending) return <ActivityIndicator color={colors.primary} style={{ marginTop: 8 }} />;
  if (!q.data?.videos.length) return null;
  return (
    <View style={{ gap: 2 }}>
      <AppText variant="overline" muted style={{ marginTop: spacing.xs }}>
        Session videos
      </AppText>
      {q.data.videos.map((v) => (
        <Pressable
          key={v.id}
          onPress={() => openVideo(v)}
          accessibilityRole="button"
          accessibilityLabel={`Play ${v.title}`}
          style={({ pressed }) => [
            styles.videoRow,
            { gap: spacing.md, borderTopColor: colors.border, opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <View style={[styles.playDot, { backgroundColor: colors.primarySoft }]}>
            <Ionicons
              name={isExternalVideo(v.url) ? 'logo-youtube' : 'play'}
              size={16}
              color={colors.primary}
            />
          </View>
          <AppText style={{ flex: 1 }} numberOfLines={2}>
            {v.title}
          </AppText>
          <AppText variant="caption" muted>
            Watch
          </AppText>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </Pressable>
      ))}
    </View>
  );
}

interface SessionCardProps {
  lesson: Lesson;
  /** "Session 3" — counted from the first class. */
  number: number;
  defaultOpen?: boolean;
}

/**
 * Course-module style card: "Session N ✓", title, task progress and status.
 * Tap to open it in place and see the summary, topics, tasks and videos.
 */
export function SessionCard({ lesson, number, defaultOpen = false }: SessionCardProps) {
  const { colors, spacing, radius } = useAppTheme();
  const [open, setOpen] = useState(defaultOpen);
  const isMentor = useRole() === 'MENTOR';
  const status: Status = isMentor ? mentorStatusOf(lesson, colors) : statusOf(lesson, colors);
  const total = lesson.tasks.length;
  const done = lesson.tasks.filter((t) => t.done).length;

  return (
    <View
      style={[
        styles.card,
        {
          borderRadius: radius.lg,
          borderColor: open ? colors.primary : colors.border,
          backgroundColor: colors.surface,
          padding: spacing.md + 2,
        },
      ]}
    >
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Session ${number}, ${lesson.title}, ${status.label}`}
        style={{ gap: 6 }}
      >
        <View style={[styles.row, { gap: 6 }]}>
          <AppText variant="caption" muted style={{ fontSize: 13 }}>
            Session {number} · {formatDate(lesson.date, { year: undefined })}
          </AppText>
          {status.done ? <Ionicons name="checkmark" size={16} color={colors.success} /> : null}
          <View style={{ flex: 1 }} />
          <Ionicons
            name={open ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={colors.textMuted}
          />
        </View>
        <AppText variant="heading">{lesson.title}</AppText>
        <View style={[styles.row, { gap: spacing.sm, flexWrap: 'wrap', marginTop: 2 }]}>
          <View style={[styles.pill, { borderColor: colors.border, borderRadius: radius.sm }]}>
            <AppText variant="caption">
              {isMentor
                ? `${total} task${total === 1 ? '' : 's'} · ${lesson._count.videos} video${lesson._count.videos === 1 ? '' : 's'}`
                : total
                  ? `Tasks: ${done}/${total} done`
                  : 'Tasks: none'}
            </AppText>
          </View>
          <AppText variant="label" color={status.color}>
            {status.label}
          </AppText>
        </View>
      </Pressable>

      {open ? (
        <View style={{ gap: spacing.md, marginTop: spacing.md }}>
          <AppText muted>{lesson.summary}</AppText>
          {lesson.topics.length ? (
            <View style={[styles.row, { flexWrap: 'wrap', gap: 6 }]}>
              {lesson.topics.map((t) => (
                <Chip key={t} label={t} tone="primary" />
              ))}
            </View>
          ) : null}
          {total ? (
            <TaskChecklist
              lessonId={lesson.id}
              tasks={lesson.tasks}
              mode={isMentor ? 'mentor' : 'student'}
            />
          ) : null}
          {lesson._count.videos ? <SessionVideos lessonId={lesson.id} /> : null}
          <Pressable
            onPress={() => router.push({ pathname: '/lessons/[id]', params: { id: lesson.id } })}
            accessibilityRole="button"
            style={[styles.row, { gap: 4, alignSelf: 'flex-start' }]}
            hitSlop={8}
          >
            <AppText variant="label" color={colors.primary}>
              Open full session
            </AppText>
            <Ionicons name="arrow-forward" size={16} color={colors.primary} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  card: {
    borderWidth: 1,
    shadowColor: '#2E1065',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  pill: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 5 },
  videoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  playDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
